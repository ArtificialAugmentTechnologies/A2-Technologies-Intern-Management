#!/usr/bin/env node
// =====================================================================
// MongoDB -> Neon PostgreSQL data migration (zero-data-loss, idempotent).
//
//   node scripts/migrate-mongodb-to-postgresql.js --dry-run
//       Reads MongoDB, converts and validates EVERY document, writes nothing.
//
//   node scripts/migrate-mongodb-to-postgresql.js --confirm
//       Inserts into PostgreSQL. Requires the Prisma migration to be applied.
//
// SAFETY
//   * MongoDB is only read (find / countDocuments). Nothing is modified.
//   * PostgreSQL rows are only INSERTED. Nothing is updated, deleted,
//     dropped or truncated. A row whose id already exists is never
//     overwritten - it is reported as "already present".
//   * Each MongoDB document (with all its embedded arrays) is inserted in a
//     single transaction: it is either fully migrated or not at all.
//   * Re-running is safe: already-migrated documents are skipped, failed
//     ones are retried (resumable + idempotent).
//   * Every failure is reported with the original ObjectId and the reason.
//   * Reports contain ObjectIds and counts only - no secrets, no personal data.
// =====================================================================
const fs = require("fs");
const path = require("path");
const {
  ROOT, connectMongo, createPrisma, redactUrl, getMongoUri, getPostgresUrl, timestamp, ensureDir,
} = require("./lib/context");
const { COLLECTIONS, TransformError, RefSet } = require("./lib/transform");

const args = new Set(process.argv.slice(2));
const DRY_RUN = args.has("--dry-run");
const CONFIRMED = args.has("--confirm");

const CHILD_TABLE_MODELS = {
  user_documents: "userDocument",
  learning_assignment_interns: "learningAssignmentIntern",
  learning_tasks: "learningTask",
  learning_task_resources: "learningTaskResource",
  learning_submissions: "learningSubmission",
  learning_submission_attempts: "learningSubmissionAttempt",
  project_interns: "projectIntern",
  project_tasks: "projectTask",
  project_task_submissions: "projectTaskSubmission",
};

const describePrismaError = (error) => {
  if (error?.code === "P2002") {
    const target = error.meta?.target || error.meta?.driverAdapterError?.cause?.constraint?.fields;
    return `unique constraint conflict on ${JSON.stringify(target ?? "unknown")} - an existing PostgreSQL row already uses this value (not overwritten)`;
  }
  if (error?.code === "P2003") {
    return `foreign key violation (${error.meta?.field_name || error.meta?.constraint || "unknown"})`;
  }
  const msg = String(error?.message || error).split("\n").filter(Boolean);
  return `${error?.code ? error.code + ": " : ""}${msg[msg.length - 1]}`.slice(0, 500);
};

(async () => {
  if (!DRY_RUN && !CONFIRMED) {
    console.error(
      "Refusing to write without explicit confirmation.\n" +
        "  Preview (no writes):  npm run db:migrate:data:dry-run\n" +
        "  Migrate:              npm run db:migrate:data -- --confirm",
    );
    process.exit(1);
  }

  const startedAt = new Date();
  console.log(`Mode:            ${DRY_RUN ? "DRY RUN (no PostgreSQL writes)" : "MIGRATE (insert-only)"}`);
  console.log(`MongoDB source:  ${redactUrl(getMongoUri())}`);
  if (!DRY_RUN) console.log(`PostgreSQL:      ${redactUrl(getPostgresUrl())}`);

  const { client, db } = await connectMongo();
  const prisma = DRY_RUN ? null : createPrisma();

  const report = {
    mode: DRY_RUN ? "dry-run" : "migrate",
    startedAt: startedAt.toISOString(),
    sourceDatabase: db.databaseName,
    collections: [],
    unmappedCollections: [],
    status: "UNKNOWN",
    problems: [],
  };

  try {
    // ------------------------------------------------------------------
    // 0. Preconditions on PostgreSQL
    // ------------------------------------------------------------------
    if (!DRY_RUN) {
      const tables = await prisma.$queryRawUnsafe(
        `SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'`,
      );
      const names = new Set(tables.map((t) => t.table_name));
      const missing = COLLECTIONS.map((c) => c.table).filter((t) => !names.has(t));
      if (missing.length || !names.has("_prisma_migrations")) {
        throw new Error(
          `Schema not applied (missing: ${missing.join(", ") || "_prisma_migrations"}). Run "npm run db:migrate:deploy" first.`,
        );
      }
    }

    // ------------------------------------------------------------------
    // 1. Inventory every MongoDB collection (never assume empty = done)
    // ------------------------------------------------------------------
    const allCollections = (await db.listCollections({}, { nameOnly: false }).toArray())
      .filter((c) => c.type === "collection" && !c.name.startsWith("system."));
    const mappedNames = new Set(COLLECTIONS.map((c) => c.name));
    for (const c of allCollections) {
      if (!mappedNames.has(c.name)) {
        const count = await db.collection(c.name).countDocuments();
        report.unmappedCollections.push({ name: c.name, count });
        if (count > 0) {
          report.problems.push(`Collection "${c.name}" has ${count} documents but no PostgreSQL mapping.`);
        }
      }
    }

    // Source id sets for reference checks.
    const sourceIds = {};
    for (const spec of COLLECTIONS) {
      const ids = await db.collection(spec.name).find({}, { projection: { _id: 1 } }).toArray();
      sourceIds[spec.name] = new Set(ids.map((d) => String(d._id)));
    }

    // Ids available in PostgreSQL (or, in dry-run, that transformed OK).
    const available = { users: new Set(), courses: new Set(), sprints: new Set() };
    if (!DRY_RUN) {
      (await prisma.user.findMany({ select: { id: true } })).forEach((r) => available.users.add(r.id));
      (await prisma.course.findMany({ select: { id: true } })).forEach((r) => available.courses.add(r.id));
      (await prisma.sprint.findMany({ select: { id: true } })).forEach((r) => available.sprints.add(r.id));
    }

    const refs = {
      userIds: new RefSet("user", available.users, sourceIds.users),
      courseIds: new RefSet("course", available.courses, sourceIds.courses),
      sprintIds: new RefSet("sprint", available.sprints, sourceIds.sprints),
    };

    // ------------------------------------------------------------------
    // 2. Migrate collection by collection, document by document
    // ------------------------------------------------------------------
    for (const spec of COLLECTIONS) {
      const coll = db.collection(spec.name);
      const sourceCount = await coll.countDocuments();
      const entry = {
        collection: spec.name,
        table: spec.table,
        sourceCount,
        read: 0,
        convertedOk: 0,
        inserted: 0,
        alreadyPresent: 0,
        failed: 0,
        failures: [],
        childRows: {},
        defaultsApplied: {},
        notes: [],
      };

      const cursor = coll.find({}).sort({ _id: 1 });
      for await (const doc of cursor) {
        entry.read++;
        const originalId = String(doc._id);
        let result;
        try {
          result = spec.transform(doc, refs);
          entry.convertedOk++;
        } catch (error) {
          entry.failed++;
          entry.failures.push({
            id: originalId,
            stage: "convert",
            reason: error instanceof TransformError ? error.message : `unexpected: ${error.message}`,
          });
          continue;
        }

        for (const n of result.ctx.notes) {
          if (n.startsWith("default:")) {
            const key = n.slice(8);
            entry.defaultsApplied[key] = (entry.defaultsApplied[key] || 0) + 1;
          } else {
            entry.notes.push({ id: originalId, note: n });
          }
        }

        const markAvailable = () => {
          if (spec.name === "users") available.users.add(result.id);
          if (spec.name === "courses") available.courses.add(result.id);
          if (spec.name === "sprints") available.sprints.add(result.id);
        };

        if (DRY_RUN) {
          for (const [table, n] of Object.entries(result.childCounts)) {
            entry.childRows[table] = (entry.childRows[table] || 0) + n;
          }
          markAvailable();
          continue;
        }

        try {
          const exists = await prisma[spec.model].findUnique({
            where: { id: result.id },
            select: { id: true },
          });
          if (exists) {
            entry.alreadyPresent++;
            markAvailable();
            continue;
          }

          // One nested create = one transaction (parent + all embedded rows).
          await prisma[spec.model].create({ data: result.data, select: { id: true } });
          entry.inserted++;
          for (const [table, n] of Object.entries(result.childCounts)) {
            entry.childRows[table] = (entry.childRows[table] || 0) + n;
          }
          markAvailable();
        } catch (error) {
          entry.failed++;
          entry.failures.push({ id: originalId, stage: "insert", reason: describePrismaError(error) });
        }
      }

      report.collections.push(entry);
      const accounted = DRY_RUN ? entry.convertedOk : entry.inserted + entry.alreadyPresent;
      console.log(
        `${spec.name.padEnd(20)} -> ${spec.table.padEnd(20)} source=${String(sourceCount).padStart(4)} ` +
          (DRY_RUN
            ? `convertedOk=${entry.convertedOk} failed=${entry.failed}`
            : `inserted=${entry.inserted} alreadyPresent=${entry.alreadyPresent} failed=${entry.failed}`),
      );
      if (entry.read !== sourceCount) {
        report.problems.push(`${spec.name}: read ${entry.read} documents but countDocuments() reported ${sourceCount}.`);
      }
      if (accounted + entry.failed !== entry.read) {
        report.problems.push(`${spec.name}: ${entry.read} read but only ${accounted + entry.failed} accounted for.`);
      }
      if (entry.failed) {
        report.problems.push(`${spec.name}: ${entry.failed} document(s) failed - see failures.`);
      }
    }

    // ------------------------------------------------------------------
    // 3. Post-migration count comparison (source ids present in PostgreSQL)
    // ------------------------------------------------------------------
    if (!DRY_RUN) {
      report.countCheck = [];
      for (const spec of COLLECTIONS) {
        const ids = [...sourceIds[spec.name]];
        const presentFromSource = ids.length
          ? await prisma[spec.model].count({ where: { id: { in: ids } } })
          : 0;
        const totalInTable = await prisma[spec.model].count();
        const ok = presentFromSource === ids.length;
        report.countCheck.push({
          collection: spec.name,
          table: spec.table,
          sourceDocuments: ids.length,
          sourceIdsFoundInPostgres: presentFromSource,
          totalRowsInTable: totalInTable,
          rowsNotFromMongo: totalInTable - presentFromSource,
          ok,
        });
        if (!ok) {
          report.problems.push(`${spec.table}: ${presentFromSource}/${ids.length} source records present in PostgreSQL.`);
        }
      }
      report.childTableCounts = {};
      for (const [table, model] of Object.entries(CHILD_TABLE_MODELS)) {
        report.childTableCounts[table] = await prisma[model].count();
      }
    }

    report.status = report.problems.length
      ? "INCOMPLETE"
      : DRY_RUN
        ? "DRY_RUN_OK"
        : "MIGRATED_PENDING_VERIFICATION";
  } catch (error) {
    report.status = "ABORTED";
    report.problems.push(`Aborted: ${error.message}`);
    console.error(`\nABORTED: ${error.message}`);
  } finally {
    await client.close();
    if (prisma) await prisma.$disconnect();
  }

  report.finishedAt = new Date().toISOString();

  // --------------------------------------------------------------------
  // 4. Write report (JSON + Markdown)
  // --------------------------------------------------------------------
  const outDir = ensureDir(path.join(ROOT, "migration-reports", `${DRY_RUN ? "dry-run" : "migrate"}-${timestamp()}`));
  fs.writeFileSync(path.join(outDir, "migration-report.json"), JSON.stringify(report, null, 2));
  fs.writeFileSync(path.join(outDir, "migration-report.md"), toMarkdown(report));

  console.log(`\nStatus: ${report.status}`);
  for (const p of report.problems) console.log(`  - ${p}`);
  console.log(`Report: ${path.relative(ROOT, outDir)}`);
  process.exit(report.problems.length ? 2 : 0);
})().catch((error) => {
  console.error("Migration failed:", error.message);
  process.exit(1);
});

function toMarkdown(r) {
  const lines = [];
  lines.push(`# MongoDB -> PostgreSQL migration report (${r.mode})`, "");
  lines.push(`- Started: ${r.startedAt}`, `- Finished: ${r.finishedAt}`, `- Source database: ${r.sourceDatabase}`, `- **Status: ${r.status}**`, "");
  lines.push("## Collections", "");
  lines.push("| MongoDB collection | PostgreSQL table | Source count | Converted OK | Inserted | Already present (skipped) | Failed |");
  lines.push("|---|---|---:|---:|---:|---:|---:|");
  for (const c of r.collections) {
    lines.push(`| ${c.collection} | ${c.table} | ${c.sourceCount} | ${c.convertedOk} | ${c.inserted} | ${c.alreadyPresent} | ${c.failed} |`);
  }
  lines.push("");
  const children = r.collections.filter((c) => Object.keys(c.childRows).length);
  if (children.length) {
    lines.push("## Embedded arrays -> child tables (rows from this run)", "");
    lines.push("| From collection | Child table | Rows |", "|---|---|---:|");
    for (const c of children) for (const [t, n] of Object.entries(c.childRows)) lines.push(`| ${c.collection} | ${t} | ${n} |`);
    lines.push("");
  }
  if (r.countCheck) {
    lines.push("## Count comparison", "");
    lines.push("| Table | Source docs | Source ids found in PostgreSQL | Total rows | Rows not from MongoDB | OK |", "|---|---:|---:|---:|---:|---|");
    for (const c of r.countCheck) lines.push(`| ${c.table} | ${c.sourceDocuments} | ${c.sourceIdsFoundInPostgres} | ${c.totalRowsInTable} | ${c.rowsNotFromMongo} | ${c.ok ? "yes" : "**NO**"} |`);
    lines.push("");
  }
  if (r.unmappedCollections.length) {
    lines.push("## Collections without a mapping", "");
    for (const u of r.unmappedCollections) lines.push(`- ${u.name}: ${u.count} documents`);
    lines.push("");
  }
  lines.push("## Failures", "");
  const failures = r.collections.flatMap((c) => c.failures.map((f) => ({ ...f, collection: c.collection })));
  if (!failures.length) lines.push("None.");
  for (const f of failures) lines.push(`- ${f.collection} \`${f.id}\` (${f.stage}): ${f.reason}`);
  lines.push("", "## Conversion notes (orphaned references, legacy fields, derived values)", "");
  const notes = r.collections.flatMap((c) => c.notes.map((n) => ({ ...n, collection: c.collection })));
  if (!notes.length) lines.push("None.");
  for (const n of notes) lines.push(`- ${n.collection} \`${n.id}\`: ${n.note}`);
  lines.push("", "## Mongoose defaults applied for missing fields", "");
  const defaults = r.collections.flatMap((c) => Object.entries(c.defaultsApplied).map(([k, v]) => `- ${k}: ${v} record(s)`));
  lines.push(...(defaults.length ? defaults : ["None."]));
  lines.push("", "## Problems", "");
  lines.push(...(r.problems.length ? r.problems.map((p) => `- ${p}`) : ["None."]));
  return lines.join("\n") + "\n";
}

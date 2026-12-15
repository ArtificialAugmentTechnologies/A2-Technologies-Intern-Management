#!/usr/bin/env node
// =====================================================================
// READ-ONLY verification of the MongoDB -> PostgreSQL migration.
//
// For every MongoDB document it checks:
//   1. ROW CHECK: the PostgreSQL row (and every child row created from
//      embedded arrays) exists and each column equals the source value
//      (dates to the millisecond, numbers exactly, arrays in order,
//      legacy JSON, bcrypt hashes byte-for-byte).
//   2. API CHECK: the backend serializer (models/*.js) rebuilds the same
//      document shape the frontend received from Mongoose - every value
//      present in MongoDB must appear identically in the API output.
// Plus database-wide checks: counts, foreign keys, unique constraints.
// Only SELECT statements / find() are used.
// =====================================================================
const fs = require("fs");
const path = require("path");
const { createRequire } = require("module");
const {
  ROOT, BACKEND, EJSON, connectMongo, createPrisma, redactUrl, getMongoUri, getPostgresUrl, timestamp, ensureDir,
} = require("./lib/context");
const { COLLECTIONS, RefSet } = require("./lib/transform");

const backendRequire = createRequire(path.join(BACKEND, "package.json"));
const { userInclude, userToJSON } = backendRequire("./src/models/user");
const { attendanceToJSON } = backendRequire("./src/models/attendance");
const { attendanceSessionToJSON } = backendRequire("./src/models/attendanceSession");
const { courseToJSON } = backendRequire("./src/models/course");
const { sprintToJSON } = backendRequire("./src/models/sprint");
const { lessonToJSON } = backendRequire("./src/models/lesson");
const { learningAssignmentInclude, learningAssignmentToJSON } = backendRequire("./src/models/learningAssignment");
const { projectInclude, projectToJSON } = backendRequire("./src/models/project");

// How to load a full row (with children) and serialize it per collection.
const LOADERS = {
  users: { include: userInclude, toJSON: userToJSON },
  courses: { include: undefined, toJSON: courseToJSON },
  sprints: { include: undefined, toJSON: sprintToJSON },
  lessons: { include: undefined, toJSON: lessonToJSON },
  attendances: { include: undefined, toJSON: attendanceToJSON },
  attendancesessions: { include: undefined, toJSON: attendanceSessionToJSON },
  learningassignments: { include: learningAssignmentInclude, toJSON: learningAssignmentToJSON },
  projects: { include: projectInclude(), toJSON: (row) => projectToJSON(row) },
};

// Prisma relation name for each nested `create` key.
const RELATION_KEYS = new Set(["documents", "interns", "tasks", "resources", "submissions", "attempts", "submissionHistory"]);

const stable = (value) => JSON.stringify(value, (key, v) =>
  v && typeof v === "object" && !Array.isArray(v)
    ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b)))
    : v,
);

const sameScalar = (expected, actual) => {
  if (expected === null) return actual === null;
  if (expected instanceof Date) return actual instanceof Date && actual.getTime() === expected.getTime();
  if (Array.isArray(expected)) return Array.isArray(actual) && stable(expected) === stable(actual);
  if (typeof expected === "object") return stable(expected) === stable(actual);
  return expected === actual;
};

const fmt = (v) => (v instanceof Date ? v.toISOString() : JSON.stringify(v));

// 1. ROW CHECK - expected Prisma create input vs actual row.
function compareRow(expected, actual, where, diffs) {
  for (const [key, value] of Object.entries(expected)) {
    if (value === undefined) continue; // filled by a column default (reported by the migrator)
    if (RELATION_KEYS.has(key)) {
      const expChildren = value.create || [];
      const actChildren = actual[key] || [];
      if (expChildren.length !== actChildren.length) {
        diffs.push(`${where}.${key}: expected ${expChildren.length} rows, found ${actChildren.length}`);
      }
      expChildren.forEach((child, i) => {
        const match = child.id
          ? actChildren.find((c) => c.id === child.id)
          : actChildren.find((c) => c.internId === child.internId);
        if (!match) {
          diffs.push(`${where}.${key}[${i}] (${child.id || child.internId}): missing in PostgreSQL`);
          return;
        }
        compareRow(child, match, `${where}.${key}[${child.id || child.internId}]`, diffs);
      });
      continue;
    }
    if (key === "legacy") {
      // Stored as Extended JSON (relaxed); compare structurally.
      if (!sameScalar(value, actual.legacy ?? null)) {
        diffs.push(`${where}.legacy: expected ${stable(value)}, found ${stable(actual.legacy)}`);
      }
      continue;
    }
    if (!sameScalar(value, actual[key])) {
      diffs.push(`${where}.${key}: expected ${fmt(value)}, found ${fmt(actual[key])}`);
    }
  }
}

// 2. API CHECK - Mongo document (as JSON) vs serialized PostgreSQL row.
const toPlain = (doc) => JSON.parse(JSON.stringify(EJSON.serialize(doc, { relaxed: true }), (k, v) => {
  if (v && typeof v === "object" && !Array.isArray(v)) {
    if ("$oid" in v) return v.$oid;
    if ("$date" in v) return new Date(typeof v.$date === "string" ? v.$date : v.$date.$numberLong ? Number(v.$date.$numberLong) : v.$date).toISOString();
  }
  return v;
}));

function compareApi(source, api, where, issues, added) {
  if (source === null || source === undefined) return;
  if (Array.isArray(source)) {
    if (!Array.isArray(api) || api.length !== source.length) {
      issues.push(`${where}: array length ${source.length} in MongoDB, ${Array.isArray(api) ? api.length : typeof api} in API`);
      return;
    }
    source.forEach((item, i) => compareApi(item, api[i], `${where}[${i}]`, issues, added));
    return;
  }
  if (typeof source === "object") {
    if (!api || typeof api !== "object") {
      issues.push(`${where}: object in MongoDB, ${fmt(api)} in API`);
      return;
    }
    for (const [key, value] of Object.entries(source)) {
      if (key === "__v") continue; // Mongoose version key (kept in legacy, not an API field)
      if (!(key in api)) {
        if (value === null) continue; // Mongoose returned null; omitted key is equivalent for the UI
        issues.push(`${where}.${key}: present in MongoDB (${fmt(value)}) but missing in API`);
        continue;
      }
      compareApi(value, api[key], `${where}.${key}`, issues, added);
    }
    for (const key of Object.keys(api)) {
      if (!(key in source)) added.push(`${where}.${key}`);
    }
    return;
  }
  const apiValue = api instanceof Date ? api.toISOString() : api;
  if (apiValue !== source) issues.push(`${where}: MongoDB ${fmt(source)} vs API ${fmt(apiValue)}`);
}

(async () => {
  console.log(`MongoDB source: ${redactUrl(getMongoUri())}`);
  console.log(`PostgreSQL:     ${redactUrl(getPostgresUrl())}\n`);
  const { client, db } = await connectMongo();
  const prisma = createPrisma();
  const report = { verifiedAt: new Date().toISOString(), collections: [], databaseChecks: [], problems: [] };

  try {
    const sourceIds = {};
    for (const spec of COLLECTIONS) {
      const ids = await db.collection(spec.name).find({}, { projection: { _id: 1 } }).toArray();
      sourceIds[spec.name] = new Set(ids.map((d) => String(d._id)));
    }
    const allUsers = new Set((await prisma.user.findMany({ select: { id: true } })).map((r) => r.id));
    const allCourses = new Set((await prisma.course.findMany({ select: { id: true } })).map((r) => r.id));
    const allSprints = new Set((await prisma.sprint.findMany({ select: { id: true } })).map((r) => r.id));
    const refs = {
      userIds: new RefSet("user", allUsers, sourceIds.users),
      courseIds: new RefSet("course", allCourses, sourceIds.courses),
      sprintIds: new RefSet("sprint", allSprints, sourceIds.sprints),
    };

    for (const spec of COLLECTIONS) {
      const loader = LOADERS[spec.name];
      const entry = { collection: spec.name, table: spec.table, sourceCount: 0, rowChecksPassed: 0, apiChecksPassed: 0, missing: [], rowDiffs: [], apiDiffs: [], apiAddedFields: {} };
      for await (const doc of db.collection(spec.name).find({}).sort({ _id: 1 })) {
        entry.sourceCount++;
        const id = String(doc._id);
        const expected = spec.transform(doc, refs);
        const row = await prisma[spec.model].findUnique({ where: { id }, ...(loader.include ? { include: loader.include } : {}) });
        if (!row) {
          entry.missing.push(id);
          continue;
        }
        const diffs = [];
        compareRow(expected.data, row, `${spec.table}[${id}]`, diffs);
        if (diffs.length) entry.rowDiffs.push(...diffs);
        else entry.rowChecksPassed++;

        const issues = [];
        const added = [];
        compareApi(toPlain(doc), toPlain(loader.toJSON(row)), `${spec.name}[${id}]`, issues, added);
        if (issues.length) entry.apiDiffs.push(...issues);
        else entry.apiChecksPassed++;
        for (const a of added) {
          const key = a.replace(/\[[^\]]+\]/g, "[]");
          entry.apiAddedFields[key] = (entry.apiAddedFields[key] || 0) + 1;
        }
      }
      report.collections.push(entry);
      const ok = !entry.missing.length && !entry.rowDiffs.length && !entry.apiDiffs.length;
      console.log(`${ok ? "OK  " : "FAIL"} ${spec.name.padEnd(20)} source=${String(entry.sourceCount).padStart(4)} rowChecks=${entry.rowChecksPassed} apiChecks=${entry.apiChecksPassed} missing=${entry.missing.length} rowDiffs=${entry.rowDiffs.length} apiDiffs=${entry.apiDiffs.length}`);
      if (!ok) report.problems.push(`${spec.name}: ${entry.missing.length} missing, ${entry.rowDiffs.length} row differences, ${entry.apiDiffs.length} API differences`);
    }

    // ---- database-wide checks -----------------------------------------------
    const check = async (name, sql, expectZero = true) => {
      const rows = await prisma.$queryRawUnsafe(sql);
      const n = Number(rows[0]?.n ?? 0);
      const ok = expectZero ? n === 0 : true;
      report.databaseChecks.push({ name, result: n, ok });
      console.log(`${ok ? "OK  " : "FAIL"} ${name}: ${n}`);
      if (!ok) report.problems.push(`${name}: ${n}`);
    };

    console.log("");
    await check("duplicate user emails", `SELECT count(*) AS n FROM (SELECT email FROM users GROUP BY email HAVING count(*) > 1) d`);
    await check("duplicate personal internIds", `SELECT count(*) AS n FROM (SELECT "internId" FROM users WHERE "internId" IS NOT NULL GROUP BY "internId" HAVING count(*) > 1) d`);
    await check("duplicate attendance (intern, date)", `SELECT count(*) AS n FROM (SELECT "internId", "attendanceDate" FROM attendance WHERE "internId" IS NOT NULL GROUP BY 1, 2 HAVING count(*) > 1) d`);
    await check("attendance rows pointing to a missing user", `SELECT count(*) AS n FROM attendance a LEFT JOIN users u ON u.id = a."internId" WHERE a."internId" IS NOT NULL AND u.id IS NULL`);
    await check("project tasks pointing to a missing project", `SELECT count(*) AS n FROM project_tasks t LEFT JOIN projects p ON p.id = t."projectId" WHERE p.id IS NULL`);
    await check("learning submissions pointing to a missing task", `SELECT count(*) AS n FROM learning_submissions s LEFT JOIN learning_tasks t ON t.id = s."taskId" WHERE t.id IS NULL`);
    await check("project task assignee not a project member", `SELECT count(*) AS n FROM project_tasks t WHERE t."assignedToId" IS NOT NULL AND NOT EXISTS (SELECT 1 FROM project_interns pi WHERE pi."projectId" = t."projectId" AND pi."internId" = t."assignedToId")`);
    await check("learning submission intern not an assignment member", `SELECT count(*) AS n FROM learning_submissions s JOIN learning_tasks t ON t.id = s."taskId" WHERE s."internId" IS NOT NULL AND NOT EXISTS (SELECT 1 FROM learning_assignment_interns ai WHERE ai."assignmentId" = t."assignmentId" AND ai."internId" = s."internId")`);
    await check("users with a password hash", `SELECT count(*) AS n FROM users WHERE password IS NOT NULL`, false);
    await check("rows with orphaned references preserved in legacy", `SELECT (SELECT count(*) FROM attendance WHERE legacy ? 'orphanedRefs') + (SELECT count(*) FROM attendance_sessions WHERE legacy ? 'orphanedRefs') + (SELECT count(*) FROM learning_submissions WHERE legacy ? 'orphanedRefs') + (SELECT count(*) FROM project_tasks WHERE legacy ? 'orphanedRefs') + (SELECT count(*) FROM projects WHERE legacy ? 'orphanedRefs') + (SELECT count(*) FROM learning_assignments WHERE legacy ? 'orphanedRefs') AS n`, false);
    const fkCount = await prisma.$queryRawUnsafe(`SELECT count(*) AS n FROM information_schema.table_constraints WHERE constraint_type = 'FOREIGN KEY' AND table_schema = 'public'`);
    const uqCount = await prisma.$queryRawUnsafe(`SELECT count(*) AS n FROM pg_indexes WHERE schemaname = 'public' AND indexdef ILIKE 'CREATE UNIQUE INDEX%'`);
    const ckCount = await prisma.$queryRawUnsafe(`SELECT count(*) AS n FROM information_schema.table_constraints WHERE constraint_type = 'CHECK' AND table_schema = 'public' AND constraint_name LIKE '%\\_check' ESCAPE '\\'`);
    report.schema = { foreignKeys: Number(fkCount[0].n), uniqueIndexes: Number(uqCount[0].n), checkConstraints: Number(ckCount[0].n) };
    console.log(`\nSchema: ${report.schema.foreignKeys} foreign keys, ${report.schema.uniqueIndexes} unique indexes, ${report.schema.checkConstraints} CHECK constraints`);
  } finally {
    await client.close();
    await prisma.$disconnect();
  }

  report.status = report.problems.length ? "VERIFICATION_FAILED" : "VERIFIED";
  const outDir = ensureDir(path.join(ROOT, "migration-reports", `verify-${timestamp()}`));
  fs.writeFileSync(path.join(outDir, "verification-report.json"), JSON.stringify(report, null, 2));
  console.log(`\nStatus: ${report.status}`);
  for (const p of report.problems) console.log(`  - ${p}`);
  console.log(`Report: ${path.relative(ROOT, outDir)}`);
  process.exit(report.problems.length ? 2 : 0);
})().catch((error) => {
  console.error("Verification failed:", error.message);
  process.exit(1);
});

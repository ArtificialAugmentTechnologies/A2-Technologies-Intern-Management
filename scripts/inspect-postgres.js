#!/usr/bin/env node
// =====================================================================
// READ-ONLY inspection of the target Neon PostgreSQL database.
// Lists every schema/table with exact row counts and the Prisma migration
// history, so existing data can be checked BEFORE anything is written.
// Runs only SELECT statements.
// =====================================================================
const { createPrisma, redactUrl, getPostgresUrl } = require("./lib/context");

const APP_TABLES = [
  "users", "user_documents", "attendance", "attendance_sessions", "courses",
  "sprints", "lessons", "learning_assignments", "learning_assignment_interns",
  "learning_tasks", "learning_task_resources", "learning_submissions",
  "learning_submission_attempts", "projects", "project_interns",
  "project_tasks", "project_task_submissions",
];

(async () => {
  console.log(`PostgreSQL target: ${redactUrl(getPostgresUrl())}`);
  const prisma = createPrisma();
  try {
    const [info] = await prisma.$queryRawUnsafe(
      "SELECT current_database() AS db, current_user AS usr, version() AS version",
    );
    console.log(`Database: ${info.db}  (user: ${info.usr})`);
    console.log(`Server:   ${String(info.version).split(",")[0]}\n`);

    const tables = await prisma.$queryRawUnsafe(`
      SELECT table_schema, table_name
      FROM information_schema.tables
      WHERE table_type = 'BASE TABLE'
        AND table_schema NOT IN ('pg_catalog', 'information_schema')
      ORDER BY table_schema, table_name`);

    if (tables.length === 0) {
      console.log("No user tables exist yet. The database is empty.");
    } else {
      console.log("Existing tables (exact row counts):");
      for (const t of tables) {
        const [{ n }] = await prisma.$queryRawUnsafe(
          `SELECT count(*)::bigint AS n FROM "${t.table_schema}"."${t.table_name}"`,
        );
        const mark = t.table_schema === "public" && APP_TABLES.includes(t.table_name) ? "app " : "    ";
        console.log(`  ${mark}${t.table_schema}.${t.table_name}: ${n}`);
      }
    }

    const hasMigrations = tables.some((t) => t.table_schema === "public" && t.table_name === "_prisma_migrations");
    if (hasMigrations) {
      const rows = await prisma.$queryRawUnsafe(
        `SELECT migration_name, finished_at, rolled_back_at FROM "_prisma_migrations" ORDER BY started_at`,
      );
      console.log("\nPrisma migration history:");
      for (const r of rows) {
        console.log(`  ${r.migration_name}  finished=${r.finished_at ? r.finished_at.toISOString() : "NO"}${r.rolled_back_at ? "  ROLLED BACK" : ""}`);
      }
    }

    const conflicting = tables.filter(
      (t) => t.table_schema === "public" && APP_TABLES.includes(t.table_name),
    );
    if (conflicting.length && !hasMigrations) {
      console.log(
        "\nWARNING: application table names already exist but were not created by this project's Prisma migrations. Do NOT run db:migrate:deploy until this is reviewed.",
      );
    }
  } finally {
    await prisma.$disconnect();
  }
})().catch((error) => {
  console.error("Inspection failed:", error.message);
  process.exit(1);
});

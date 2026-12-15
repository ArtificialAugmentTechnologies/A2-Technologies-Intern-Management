// Prisma CLI configuration (Prisma 7), used by the root npm scripts
// (prisma:generate, db:migrate:deploy, db:migrate:status).
// Credentials are read from backend/.env - nothing is hard-coded here.
const path = require("path");
const { createRequire } = require("module");

const backendRequire = createRequire(path.join(__dirname, "backend", "package.json"));
backendRequire("dotenv").config({
  path: path.join(__dirname, "backend", ".env"),
  quiet: true,
});

const { defineConfig } = require("prisma/config");

module.exports = defineConfig({
  schema: path.join(__dirname, "prisma", "schema.prisma"),
  migrations: {
    path: path.join(__dirname, "prisma", "migrations"),
  },
  datasource: {
    // Migrations must use the DIRECT (non-pooled) Neon connection string.
    // Falls back to DATABASE_URL if DIRECT_URL is not set.
    url: process.env.DIRECT_URL || process.env.DATABASE_URL,
  },
});

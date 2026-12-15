// Shared setup for the database scripts.
// - Loads backend/.env (real credentials stay there, never printed).
// - Resolves backend dependencies (dotenv, Prisma client, pg adapter).
// - Resolves the MongoDB driver from the root devDependencies.
const path = require("path");
const fs = require("fs");
const { createRequire } = require("module");

const ROOT = path.resolve(__dirname, "..", "..");
const BACKEND = path.join(ROOT, "backend");
const backendRequire = createRequire(path.join(BACKEND, "package.json"));

backendRequire("dotenv").config({ path: path.join(BACKEND, ".env"), quiet: true });

const mongodb = require("mongodb");
const { EJSON } = mongodb.BSON;

const timestamp = () => new Date().toISOString().replace(/[:.]/g, "-");

// Redact credentials in any connection string before it is logged.
const redactUrl = (url) => {
  if (!url) return "(not set)";
  try {
    const parsed = new URL(url.trim());
    return `${parsed.protocol}//${parsed.username ? "***:***@" : ""}${parsed.host}${parsed.pathname}`;
  } catch {
    return "(unparseable connection string)";
  }
};

const getMongoUri = () => (process.env.CONNECTION_STRING || process.env.MONGODB_URI || "").trim();

// Migrations / bulk scripts prefer the direct (non-pooled) Neon endpoint.
const getPostgresUrl = () =>
  (process.env.DIRECT_URL || process.env.DATABASE_URL || "").trim();

const connectMongo = async () => {
  const uri = getMongoUri();
  if (!uri) throw new Error("CONNECTION_STRING (MongoDB) is not set in backend/.env");
  const client = new mongodb.MongoClient(uri, {
    // Read from the primary so counts are authoritative.
    readPreference: "primary",
  });
  await client.connect();
  // Database name comes from the connection string (same as Mongoose used).
  const db = client.db();
  return { client, db };
};

const createPrisma = () => {
  const url = getPostgresUrl();
  if (!url) throw new Error("DATABASE_URL / DIRECT_URL (Neon) is not set in backend/.env");
  const generated = path.join(BACKEND, "src", "generated", "prisma");
  if (!fs.existsSync(generated)) {
    throw new Error("Prisma client not generated. Run: npm run prisma:generate");
  }
  const { PrismaClient } = backendRequire("./src/generated/prisma");
  const { PrismaPg } = backendRequire("@prisma/adapter-pg");
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
};

const ensureDir = (dir) => {
  fs.mkdirSync(dir, { recursive: true });
  return dir;
};

module.exports = {
  ROOT,
  BACKEND,
  mongodb,
  EJSON,
  timestamp,
  redactUrl,
  getMongoUri,
  getPostgresUrl,
  connectMongo,
  createPrisma,
  ensureDir,
};

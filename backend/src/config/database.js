const prisma = require("./prisma");
require("dotenv").config({ quiet: true });

async function connectionDB() {
  if (!process.env.DATABASE_URL) {
    throw new Error(
      "DATABASE_URL is not set. Add your Neon connection string to backend/.env",
    );
  }

  await prisma.$connect();
  // Fail fast if the database is unreachable.
  await prisma.$queryRaw`SELECT 1`;
}

module.exports = connectionDB;

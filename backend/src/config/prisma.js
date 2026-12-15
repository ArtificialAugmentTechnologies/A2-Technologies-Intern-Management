require("dotenv").config({ quiet: true });

const { PrismaClient } = require("../generated/prisma");
const { PrismaPg } = require("@prisma/adapter-pg");

// Pooled Neon connection string (the "-pooler" host) for the running app.
const connectionString = process.env.DATABASE_URL;

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

module.exports = prisma;

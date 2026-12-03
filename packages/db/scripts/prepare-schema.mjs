import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const prismaDir = path.resolve(__dirname, "../prisma");
const targetSchema = path.join(prismaDir, "schema.prisma");
const postgresSchema = path.join(prismaDir, "schema.postgres.prisma");

const dbUrl = process.env.DATABASE_URL || "";
const isPostgres =
  dbUrl.startsWith("postgres://") || dbUrl.startsWith("postgresql://");

if (isPostgres) {
  const pgContent = fs.readFileSync(postgresSchema, "utf8");
  fs.writeFileSync(targetSchema, pgContent, "utf8");
  console.log("[db:prepare] Configured Prisma schema for PostgreSQL.");
} else {
  const current = fs.readFileSync(targetSchema, "utf8");
  if (!current.includes('provider = "sqlite"')) {
    const sqliteContent = current.replace(
      'provider = "postgresql"',
      'provider = "sqlite"'
    );
    fs.writeFileSync(targetSchema, sqliteContent, "utf8");
  }
  console.log("[db:prepare] Configured Prisma schema for SQLite.");
}

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error(
    "DATABASE_URL is not configured. Add it to .env before starting the application.",
  );
}

const parsedConnectionString = new URL(connectionString);
const sslMode = parsedConnectionString.searchParams.get("sslmode")?.toLowerCase();

if (sslMode && ["prefer", "require", "verify-ca"].includes(sslMode)) {
  parsedConnectionString.searchParams.set("sslmode", "verify-full");
}

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter: new PrismaPg({
      connectionString: parsedConnectionString.toString(),
    }),
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = db;
}

export default db;

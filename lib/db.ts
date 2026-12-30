import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { env } from "./env";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
const connectionString = env.DATABASE_URL;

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
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : [],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = db;
}

import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

// Verbose query logging is off by default — opt in with PRISMA_LOG=query
// (or "query,info,warn,error"). Spamming SQL to the terminal in dev mode
// adds real latency to each request.
const logLevels = (process.env.PRISMA_LOG?.split(",") ?? ["warn", "error"]) as
  ("query" | "info" | "warn" | "error")[];

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({ log: logLevels });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = db;
}

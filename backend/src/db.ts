import { PrismaClient } from "@prisma/client";

// Single shared Prisma client (persistence-tier gateway).
export const prisma = new PrismaClient({
  log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
});

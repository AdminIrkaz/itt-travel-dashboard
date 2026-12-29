import { databaseUrl } from "./database-url";
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ?? new PrismaClient({ datasourceUrl: databaseUrl(process.env.DATABASE_URL), log: ["warn"] });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

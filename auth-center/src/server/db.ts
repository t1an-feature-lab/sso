import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { Prisma, PrismaClient } from "@/generated/prisma/client";

const globalForDb = globalThis as typeof globalThis & {
  authCenterPrisma?: PrismaClient;
  authCenterPrismaSchema?: string;
};

// Invalidate the cached client after this schema migration during hot reloads.
const schemaVersion = "20261128000000";
export const db = globalForDb.authCenterPrisma && globalForDb.authCenterPrismaSchema === schemaVersion ? globalForDb.authCenterPrisma : new PrismaClient({
  adapter: new PrismaPg({
    connectionString: process.env.DATABASE_URL ?? "postgresql://postgres:postgres@127.0.0.1:5432/auth_center",
  }),
});

globalForDb.authCenterPrisma = db;
globalForDb.authCenterPrismaSchema = schemaVersion;

export async function serializableTransaction<T>(action: (transaction: Prisma.TransactionClient) => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await db.$transaction(action, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    } catch (error) {
      // Retry write conflicts so concurrent password and secret operations preserve their checks.
      if (attempt >= 4 || !(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2034") throw error;
    }
  }
}

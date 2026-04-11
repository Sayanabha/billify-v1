import { PrismaClient } from "@prisma/client";

declare global {
  // eslint-disable-next-line no-var
  var prisma: PrismaClient | undefined;
}

async function buildPrismaClient(): Promise<PrismaClient> {
  if (process.env.TURSO_DATABASE_URL) {
    const { createClient } = await import("@libsql/client");
    const { PrismaLibSQL } = await import("@prisma/adapter-libsql");

    const libsql = createClient({
      url: process.env.TURSO_DATABASE_URL,
      authToken: process.env.TURSO_AUTH_TOKEN || "",
    });

    const adapter = new PrismaLibSQL(libsql);
    return new PrismaClient({ adapter } as never);
  }

  return new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error"] : [],
  });
}

let _db: PrismaClient | null = null;

export async function getDb(): Promise<PrismaClient> {
  if (_db) return _db;
  if (global.prisma) {
    _db = global.prisma;
    return _db;
  }
  _db = await buildPrismaClient();
  if (process.env.NODE_ENV !== "production") {
    global.prisma = _db;
  }
  return _db;
}
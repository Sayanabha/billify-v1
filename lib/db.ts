import { PrismaClient } from "@prisma/client";

declare global {
  // eslint-disable-next-line no-var
  var prisma: PrismaClient | undefined;
}

function getDb(): PrismaClient {
  if (global.prisma) return global.prisma;

  if (process.env.TURSO_DATABASE_URL) {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { createClient } = require("@libsql/client");
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { PrismaLibSQL } = require("@prisma/adapter-libsql");

    const libsql = createClient({
      url: process.env.TURSO_DATABASE_URL,
      authToken: process.env.TURSO_AUTH_TOKEN || "",
    });

    const adapter = new PrismaLibSQL(libsql);
    global.prisma = new PrismaClient({ adapter } as never);
  } else {
    global.prisma = new PrismaClient({
      log: process.env.NODE_ENV === "development" ? ["error"] : [],
    });
  }

  return global.prisma;
}

export const db = {
  get bill() { return getDb().bill; },
  get lineItem() { return getDb().lineItem; },
  $disconnect() { return getDb().$disconnect(); },
  $transaction(...args: Parameters<PrismaClient["$transaction"]>) {
    return getDb().$transaction(...args as never[]);
  },
};
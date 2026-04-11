import { PrismaClient } from "@prisma/client";

declare global {
  // eslint-disable-next-line no-var
  var prisma: PrismaClient | undefined;
}

let db: PrismaClient;

if (process.env.TURSO_DATABASE_URL) {
  const { createClient } = require("@libsql/client");
  const { PrismaLibSQL } = require("@prisma/adapter-libsql");

  const libsql = createClient({
    url: process.env.TURSO_DATABASE_URL,
    authToken: process.env.TURSO_AUTH_TOKEN || "",
  });

  const adapter = new PrismaLibSQL(libsql);
  db = new PrismaClient({ adapter } as ConstructorParameters<typeof PrismaClient>[0]);
} else {
  if (!global.prisma) {
    global.prisma = new PrismaClient({
      log: process.env.NODE_ENV === "development" ? ["error"] : [],
    });
  }
  db = global.prisma;
}

export { db };
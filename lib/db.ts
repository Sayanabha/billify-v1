import { PrismaClient } from "@prisma/client";

declare global {
  // eslint-disable-next-line no-var
  var prisma: PrismaClient | undefined;
}

export async function getDb(): Promise<PrismaClient> {
  if (global.prisma) return global.prisma;

  let client: PrismaClient;

  if (process.env.TURSO_DATABASE_URL) {
    const { createClient } = await import("@libsql/client");
    const adapterModule = await import("@prisma/adapter-libsql");
    const PrismaLibSQL = adapterModule.PrismaLibSQL ?? adapterModule.default ?? Object.values(adapterModule)[0];

    const libsql = createClient({
      url: process.env.TURSO_DATABASE_URL,
      authToken: process.env.TURSO_AUTH_TOKEN || "",
    });

    const adapter = new PrismaLibSQL(libsql);
    client = new PrismaClient({ adapter } as never);
  } else {
    client = new PrismaClient({ log: ["error"] });
  }

  if (process.env.NODE_ENV !== "production") {
    global.prisma = client;
  }

  return client;
}
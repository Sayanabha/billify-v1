# Deploying Billify to Vercel

Billify uses a local filesystem for uploads and SQLite for storage. Both of these need adjustments before deploying to Vercel, since Vercel is a serverless platform with an ephemeral filesystem and no persistent disk.

This guide covers the minimal changes needed to get Billify running on Vercel.

---

## What needs to change for production

| Feature | Local setup | Production setup |
|---|---|---|
| Database | SQLite file on disk | Turso (hosted SQLite, free tier) |
| File uploads | `public/uploads/` folder | Vercel Blob Storage |
| OCR worker | Child process with Tesseract | Same approach works on Vercel |
| Environment variables | `.env.local` | Vercel dashboard |

---

## Step 1 - Set up Turso (hosted SQLite)

Turso is a hosted SQLite service with a free tier that is fully compatible with Prisma. It is the cleanest migration from local SQLite.

Install the Turso CLI:

```bash
npm install -g turso
```

Log in:

```bash
turso auth login
```

Create a database:

```bash
turso db create billify
```

Get your database URL and auth token:

```bash
turso db show billify --url
turso db tokens create billify
```

Save both values. You will need them shortly.

---

## Step 2 - Update Prisma for Turso

Install the Turso adapter:

```bash
npm install @prisma/adapter-turso @libsql/client
```

Update `prisma/schema.prisma` to use libsql:

```prisma
generator client {
  provider        = "prisma-client-js"
  previewFeatures = ["driverAdapters"]
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}
```

Update `lib/db.ts`:

```typescript
import { PrismaClient } from "@prisma/client";
import { PrismaLibSQL } from "@prisma/adapter-turso";
import { createClient } from "@libsql/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrismaClient() {
  const libsql = createClient({
    url: process.env.TURSO_DATABASE_URL!,
    authToken: process.env.TURSO_AUTH_TOKEN,
  });

  const adapter = new PrismaLibSQL(libsql);
  return new PrismaClient({ adapter });
}

export const db = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
```

Push your schema to Turso:

```bash
npx prisma generate
npx prisma db push --url "libsql://your-db-url.turso.io?authToken=your-token"
```

---

## Step 3 - Set up Vercel Blob for file uploads

Install the Vercel Blob SDK:

```bash
npm install @vercel/blob
```

Update `app/api/ocr/route.ts` to upload to Vercel Blob instead of local disk. Replace the file saving section:

```typescript
import { put } from "@vercel/blob";

// Replace the writeFile section with:
const blob = await put(fileName, buffer, { access: "public" });
const filePath = blob.url;
```

---

## Step 4 - Add environment variables to Vercel

Go to your Vercel project dashboard, then Settings > Environment Variables. Add all of these:

```
AUTH_USERNAME=your_username
AUTH_PASSWORD=your_password
NEXTAUTH_SECRET=your_secret
NEXTAUTH_URL=https://your-app.vercel.app
GROQ_API_KEY=your_groq_key
ALLOWED_EMAIL=your@email.com
TURSO_DATABASE_URL=libsql://your-db.turso.io
TURSO_AUTH_TOKEN=your_turso_token
BLOB_READ_WRITE_TOKEN=from_vercel_blob_dashboard
```

---

## Step 5 - Deploy

Push your code to GitHub, then connect the repo to Vercel:

1. Go to vercel.com and log in
2. Click "Add New Project"
3. Import your GitHub repository
4. Vercel auto-detects Next.js. No build config needed.
5. Click Deploy

Your app will be live at `https://billify-yourname.vercel.app` in about 90 seconds.

---

## Step 6 - Verify

- Visit your Vercel URL
- Log in with your credentials
- Upload a bill and confirm OCR and parsing work
- Save the bill and confirm it appears in the bills list
- Check reports

---

## Keeping local development working

Your local setup still uses SQLite and local file storage. To keep both working, your `lib/db.ts` should detect the environment:

```typescript
function createPrismaClient() {
  if (process.env.TURSO_DATABASE_URL) {
    const { createClient } = require("@libsql/client");
    const { PrismaLibSQL } = require("@prisma/adapter-turso");
    const libsql = createClient({
      url: process.env.TURSO_DATABASE_URL,
      authToken: process.env.TURSO_AUTH_TOKEN,
    });
    const adapter = new PrismaLibSQL(libsql);
    return new PrismaClient({ adapter });
  }

  return new PrismaClient({
    log: ["error"],
  });
}
```

When `TURSO_DATABASE_URL` is present it uses Turso. When it is not, it falls back to the local SQLite file via `DATABASE_URL`. Your `.env.local` stays unchanged for local dev.
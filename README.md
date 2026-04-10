# Billify

Your bills are a mess. Billify fixes that.

Upload a photo or PDF of any bill or receipt, and Billify will OCR it, parse it with AI, let you edit every field, save it, and generate monthly expenditure reports with charts and exports. All in one clean interface.

---

## What it does

- Upload bills and receipts in PDF, PNG, JPG, or JPEG format
- Extracts text using Tesseract OCR (runs locally, no external API needed)
- Parses the messy OCR output into structured data using Groq + LLaMA 3
- Full CRUD on every parsed bill before and after saving
- Monthly reports with category breakdowns, bar charts, CSV and PDF exports
- Single-user auth with username and password
- Everything stored locally in SQLite

---

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 14 (App Router) |
| Database | SQLite via Prisma 5 |
| Auth | NextAuth.js v4 (Credentials) |
| OCR | Tesseract.js (runs as a child process) |
| AI Parsing | Groq API + LLaMA 3.3 70B |
| Styling | Tailwind CSS |
| Charts | Recharts |
| PDF Export | jsPDF + jsPDF-AutoTable |

---

## Getting started

### Prerequisites

- Node.js 18 or higher
- Python (required by some native dependencies)
- A Groq API key (free at console.groq.com)

### Setup

Clone the repo:

```bash
git clone https://github.com/yourusername/billify.git
cd billify
```

Install dependencies:

```bash
npm install
```

Create a `.env.local` file in the root:

```env
AUTH_USERNAME=your_username
AUTH_PASSWORD=your_password
NEXTAUTH_SECRET=generate_with_node_-e_"console.log(require('crypto').randomBytes(32).toString('hex'))"
NEXTAUTH_URL=http://localhost:3000
GROQ_API_KEY=your_groq_api_key
ALLOWED_EMAIL=your@email.com
DATABASE_URL="file:./dev.db"
```

Set up the database:

```bash
npx prisma generate
npx prisma db push
```

Run the development server:

```bash
npm run dev
```

Open http://localhost:3000 and log in with the credentials you set above.

---

## Project structure
billify/
├── app/                  # Next.js App Router pages and API routes
│   ├── api/
│   │   ├── auth/         # NextAuth handler
│   │   ├── bills/        # CRUD API for bills
│   │   ├── ocr/          # File upload and OCR endpoint
│   │   └── reports/      # Monthly report aggregation
│   ├── bills/            # Bills list and detail pages
│   ├── reports/          # Reports page
│   └── (auth)/login/     # Login page
├── components/
│   ├── bills/            # UploadZone, BillEditor, BillCard
│   ├── reports/          # MonthlyChart, CategoryBreakdown
│   └── ui/               # Navbar
├── lib/                  # db, auth, ocr, groq utilities
├── prisma/               # Schema and migrations
├── tesseract-worker.js   # Standalone OCR worker (bypasses Next.js bundler)
└── types/                # Shared TypeScript types

---

## How the OCR pipeline works

1. User uploads a file via the drag-and-drop zone
2. The file is saved to `public/uploads/`
3. For images: Tesseract runs as a child process on the image directly
4. For PDFs: pdf2pic converts each page to a PNG, then Tesseract runs on each
5. Raw extracted text is sent to Groq with a structured prompt
6. LLaMA 3 returns JSON with vendor, date, category, line items, and totals
7. The app validates and recomputes totals independently (never trusts the model blindly)
8. You review and edit everything before it hits the database

---

## Known limitations

- OCR accuracy depends on image quality. Blurry or low-contrast bills will produce garbage, and even LLaMA cannot save garbage input.
- PDF support requires Ghostscript to be installed on the host machine for pdf2pic to work in production.
- SQLite is single-file and not suitable for concurrent multi-user access. Fine for personal use.
- Uploaded files are stored on disk. On serverless platforms, the filesystem is ephemeral and files will disappear between deployments.

---

## Deploying to Vercel

See [DEPLOYMENT.md](./DEPLOYMENT.md) for the full deployment guide.

---

## License

MIT. Do whatever you want with it.
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { extractText } from "@/lib/ocr";
import { writeFile, mkdir } from "fs/promises";
import { existsSync } from "fs";
import path from "path";
import { v4 as uuidv4 } from "uuid";

export const dynamic = "force-dynamic";

const ALLOWED_TYPES = ["image/png", "image/jpg", "image/jpeg", "application/pdf"];
const MAX_FILE_SIZE = 10 * 1024 * 1024;

const isProduction = process.env.NODE_ENV === "production";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: "Invalid file type. Only PDF, PNG, JPG, JPEG are allowed." },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "File too large. Maximum size is 10MB." },
        { status: 400 }
      );
    }

    const fileExt = file.name.split(".").pop()?.toLowerCase() || "png";
    const fileName = `${uuidv4()}.${fileExt}`;
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    let filePath: string;
    let localPath: string;

    if (isProduction && process.env.BLOB_READ_WRITE_TOKEN) {
      // Production: save to /tmp for OCR, upload to Vercel Blob for storage
      const { put } = await import("@vercel/blob");

      const tmpDir = "/tmp";
      localPath = path.join(tmpDir, fileName);
      await writeFile(localPath, buffer);

      const blob = await put(fileName, buffer, { access: "public" });
      filePath = blob.url;
    } else {
      // Local dev: save to public/uploads
      const uploadsDir = path.join(process.cwd(), "public", "uploads");
      if (!existsSync(uploadsDir)) {
        await mkdir(uploadsDir, { recursive: true });
      }
      localPath = path.join(uploadsDir, fileName);
      await writeFile(localPath, buffer);
      filePath = `/uploads/${fileName}`;
    }

    console.log(`File saved. Starting OCR on: ${fileName}`);

    const rawText = await extractText(localPath, fileExt);

    console.log(`OCR complete. ${rawText.length} characters extracted.`);

    return NextResponse.json({
      success: true,
      fileName,
      filePath,
      rawText,
      charCount: rawText.length,
    });
  } catch (error) {
    console.error("OCR error:", error);
    return NextResponse.json(
      { error: "Failed to process file. Please try again." },
      { status: 500 }
    );
  }
}
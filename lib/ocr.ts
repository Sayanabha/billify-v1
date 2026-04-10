import { execFile } from "child_process";
import { promisify } from "util";
import path from "path";
import fs from "fs";

const execFileAsync = promisify(execFile);

async function runTesseract(imagePath: string): Promise<string> {
  const workerScript = path.join(process.cwd(), "tesseract-worker.js");

  return new Promise((resolve, reject) => {
    const child = execFile(
      process.execPath,
      [workerScript, imagePath],
      { maxBuffer: 10 * 1024 * 1024 },
      (error, stdout, stderr) => {
        if (stderr) {
          const lines = stderr.split("\n").filter(Boolean);
          lines.forEach((line) => console.log(`[OCR] ${line}`));
        }
        if (error && !stdout) {
          reject(new Error(`Tesseract failed: ${error.message}`));
          return;
        }
        resolve(stdout || "");
      }
    );
  });
}

export async function extractTextFromImage(imagePath: string): Promise<string> {
  console.log(`Running OCR on image: ${path.basename(imagePath)}`);
  const text = await runTesseract(imagePath);
  console.log(`OCR complete. ${text.length} characters extracted.`);
  return text;
}

export async function extractTextFromPDF(pdfPath: string): Promise<string> {
  const { fromPath } = await import("pdf2pic");

  const outputDir = path.join(process.cwd(), "public", "uploads", "temp");
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const converter = fromPath(pdfPath, {
    density: 200,
    saveFilename: path.basename(pdfPath, ".pdf"),
    savePath: outputDir,
    format: "png",
    width: 1654,
    height: 2339,
  });

  const pageCount = await getPageCount(pdfPath);
  const maxPages = Math.min(pageCount, 5);

  let fullText = "";

  for (let i = 1; i <= maxPages; i++) {
    console.log(`Processing PDF page ${i} of ${maxPages}...`);
    const result = await converter(i);
    if (result.path) {
      const pageText = await extractTextFromImage(result.path);
      fullText += pageText + "\n";
      fs.unlinkSync(result.path);
    }
  }

  return fullText.trim();
}

async function getPageCount(pdfPath: string): Promise<number> {
  try {
    const pdfParse = (await import("pdf-parse")).default;
    const dataBuffer = fs.readFileSync(pdfPath);
    const data = await pdfParse(dataBuffer);
    return data.numpages;
  } catch {
    return 1;
  }
}

export async function extractText(
  filePath: string,
  fileType: string
): Promise<string> {
  const ext = fileType.toLowerCase();

  if (ext === "pdf") {
    return extractTextFromPDF(filePath);
  } else if (["png", "jpg", "jpeg"].includes(ext)) {
    return extractTextFromImage(filePath);
  } else {
    throw new Error(`Unsupported file type: ${fileType}`);
  }
}
import Groq from "groq-sdk";
import { ParsedBill, BillCategory, LineItem } from "@/types";
import { v4 as uuidv4 } from "uuid";

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

const SYSTEM_PROMPT = `You are a bill and receipt parser. Your job is to extract structured data from OCR text of bills and receipts.

Always respond with valid JSON only. No explanation, no markdown, no code blocks. Just raw JSON.

Extract the following fields:
- vendor: string (store/company name, "Unknown" if not found)
- date: string (ISO format YYYY-MM-DD, use today if not found)
- category: one of ["utilities", "grocery", "restaurant", "retail", "internet", "electricity", "water", "gas", "other"]
- lineItems: array of { description: string, quantity: number, unitPrice: number, total: number }
- subtotal: number (sum of line items before tax)
- tax: number (tax amount, 0 if not found)
- total: number (final total amount)

Rules:
- All amounts must be numbers, not strings
- If quantity is not mentioned, assume 1
- If unitPrice is not mentioned, set it equal to total for that line item
- Remove any currency symbols
- If a line item total is missing, calculate it as quantity * unitPrice
- Category inference: electricity/water/gas/internet = utilities category equivalent; grocery stores = grocery; restaurants/cafes = restaurant; clothing/electronics = retail
- If OCR text is messy or unclear, make your best inference`;

export async function parseBillWithGroq(rawText: string): Promise<ParsedBill> {
  const today = new Date().toISOString().split("T")[0];

  const userPrompt = `Parse this OCR text from a bill or receipt. Today's date is ${today}.

OCR TEXT:
${rawText}

Return JSON only.`;

  try {
    const completion = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.1,
      max_tokens: 2000,
    });

    const content = completion.choices[0]?.message?.content || "";
    console.log("Groq raw response:", content);

    const cleaned = content
      .replace(/```json/g, "")
      .replace(/```/g, "")
      .trim();

    const parsed = JSON.parse(cleaned);
    return validateAndFixBill(parsed, rawText);
  } catch (error) {
    console.error("Groq parsing error:", error);
    return getFallbackBill(rawText);
  }
}

function validateAndFixBill(parsed: Record<string, unknown>, rawText: string): ParsedBill {
  const validCategories: BillCategory[] = [
    "utilities", "grocery", "restaurant", "retail",
    "internet", "electricity", "water", "gas", "other",
  ];

  const lineItems: LineItem[] = [];

  if (Array.isArray(parsed.lineItems)) {
    for (const item of parsed.lineItems) {
      const quantity = Math.abs(Number(item.quantity) || 1);
      const unitPrice = Math.abs(Number(item.unitPrice) || 0);
      const total = Math.abs(Number(item.total) || quantity * unitPrice);

      lineItems.push({
        id: uuidv4(),
        description: String(item.description || "Item"),
        quantity,
        unitPrice,
        total,
      });
    }
  }

  // Recompute subtotal from line items - never trust the model blindly
  const computedSubtotal = lineItems.reduce((sum, item) => sum + item.total, 0);
  const tax = Math.abs(Number(parsed.tax) || 0);

  // Use computed subtotal, but if no line items were found, fall back to parsed value
  const subtotal = lineItems.length > 0
    ? parseFloat(computedSubtotal.toFixed(2))
    : Math.abs(Number(parsed.subtotal) || 0);

  // Total = subtotal + tax, but if the model's total seems reasonable, prefer it
  const modelTotal = Math.abs(Number(parsed.total) || 0);
  const computedTotal = parseFloat((subtotal + tax).toFixed(2));
  const total = modelTotal > 0 ? modelTotal : computedTotal;

  // Validate date
  let date = String(parsed.date || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    date = new Date().toISOString().split("T")[0];
  }

  return {
    vendor: String(parsed.vendor || "Unknown Vendor"),
    date,
    category: validCategories.includes(parsed.category as BillCategory)
      ? (parsed.category as BillCategory)
      : "other",
    lineItems,
    subtotal,
    tax,
    total,
    rawText,
  };
}

function getFallbackBill(rawText: string): ParsedBill {
  // Last resort: try to extract any number that looks like a total from raw text
  const amounts = rawText.match(/\d+[\.,]\d{2}/g) || [];
  const numbers = amounts.map((a) => parseFloat(a.replace(",", "."))).filter(Boolean);
  const likelyTotal = numbers.length > 0 ? Math.max(...numbers) : 0;

  return {
    vendor: "Unknown Vendor",
    date: new Date().toISOString().split("T")[0],
    category: "other",
    lineItems: [],
    subtotal: likelyTotal,
    tax: 0,
    total: likelyTotal,
    rawText,
  };
}
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { parseBillWithGroq } from "@/lib/groq";
import { db } from "@/lib/db";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { rawText, filePath, fileType, action } = body;

    // action=parse: just parse and return, do not save yet
    if (action === "parse") {
      if (!rawText) {
        return NextResponse.json({ error: "No text provided" }, { status: 400 });
      }

      console.log("Sending to Groq for parsing...");
      const parsed = await parseBillWithGroq(rawText);
      console.log("Groq parsing complete.");

      return NextResponse.json({ success: true, parsed });
    }

    // action=save: save the bill to database
    if (action === "save") {
      const { parsedBill } = body;

      if (!parsedBill) {
        return NextResponse.json({ error: "No bill data provided" }, { status: 400 });
      }

      const bill = await db.bill.create({
        data: {
          vendor: parsedBill.vendor,
          date: new Date(parsedBill.date),
          category: parsedBill.category,
          subtotal: parsedBill.subtotal,
          tax: parsedBill.tax,
          total: parsedBill.total,
          filePath: filePath || "",
          fileType: fileType || "unknown",
          rawText: parsedBill.rawText || "",
          lineItems: {
            create: parsedBill.lineItems.map((item: {
              description: string;
              quantity: number;
              unitPrice: number;
              total: number;
            }) => ({
              description: item.description,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              total: item.total,
            })),
          },
        },
        include: { lineItems: true },
      });

      return NextResponse.json({ success: true, bill });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("Bills API error:", error);
    return NextResponse.json(
      { error: "Something went wrong." },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const bills = await db.bill.findMany({
      include: { lineItems: true },
      orderBy: { date: "desc" },
    });

    return NextResponse.json({ success: true, bills });
  } catch (error) {
    console.error("Fetch bills error:", error);
    return NextResponse.json(
      { error: "Failed to fetch bills." },
      { status: 500 }
    );
  }
}
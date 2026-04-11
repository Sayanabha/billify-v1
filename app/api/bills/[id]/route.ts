import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const db = await getDb();
    const bill = await db.bill.findUnique({
      where: { id: params.id },
      include: { lineItems: true },
    });

    if (!bill) {
      return NextResponse.json({ error: "Bill not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, bill });
  } catch {
    return NextResponse.json({ error: "Failed to fetch bill." }, { status: 500 });
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { vendor, date, category, lineItems, subtotal, tax, total } = body;

    const db = await getDb();
    await db.lineItem.deleteMany({ where: { billId: params.id } });

    const bill = await db.bill.update({
      where: { id: params.id },
      data: {
        vendor,
        date: new Date(date),
        category,
        subtotal,
        tax,
        total,
        lineItems: {
          create: lineItems.map((item: {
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
  } catch (error) {
    console.error("Update bill error:", error);
    return NextResponse.json({ error: "Failed to update bill." }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const db = await getDb();
    await db.bill.delete({ where: { id: params.id } });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Failed to delete bill." }, { status: 500 });
  }
}
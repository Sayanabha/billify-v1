import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const db = await getDb();
    const bills = await db.bill.findMany({
      include: { lineItems: true },
      orderBy: { date: "asc" },
    });

    const monthMap: Record<string, {
      month: string;
      year: number;
      monthNum: number;
      totalExpenditure: number;
      billCount: number;
      byCategory: Record<string, number>;
      bills: typeof bills;
    }> = {};

    for (const bill of bills) {
      const date = new Date(bill.date);
      const year = date.getFullYear();
      const monthNum = date.getMonth();
      const key = `${year}-${String(monthNum + 1).padStart(2, "0")}`;
      const monthName = date.toLocaleString("en-IN", { month: "long" });

      if (!monthMap[key]) {
        monthMap[key] = {
          month: monthName,
          year,
          monthNum,
          totalExpenditure: 0,
          billCount: 0,
          byCategory: {},
          bills: [],
        };
      }

      monthMap[key].totalExpenditure = parseFloat(
        (monthMap[key].totalExpenditure + bill.total).toFixed(2)
      );
      monthMap[key].billCount += 1;
      monthMap[key].byCategory[bill.category] = parseFloat(
        ((monthMap[key].byCategory[bill.category] || 0) + bill.total).toFixed(2)
      );
      monthMap[key].bills.push(bill);
    }

    const reports = Object.entries(monthMap)
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([key, data]) => ({ key, ...data }));

    return NextResponse.json({ success: true, reports });
  } catch (error) {
    console.error("Reports error:", error);
    return NextResponse.json(
      { error: "Failed to generate report." },
      { status: 500 }
    );
  }
}
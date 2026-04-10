"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import MonthlyChart from "@/components/reports/MonthlyChart";
import CategoryBreakdown from "@/components/reports/CategoryBreakdown";

interface MonthReport {
  key: string;
  month: string;
  year: number;
  monthNum: number;
  totalExpenditure: number;
  billCount: number;
  byCategory: Record<string, number>;
  bills: Array<{
    id: string;
    vendor: string;
    date: string;
    category: string;
    total: number;
  }>;
}

export default function ReportsPage() {
  const { status } = useSession();
  const router = useRouter();
  const [reports, setReports] = useState<MonthReport[]>([]);
  const [selected, setSelected] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login");
  }, [status, router]);

  useEffect(() => {
    if (status === "authenticated") fetchReports();
  }, [status]);

  async function fetchReports() {
    try {
      const res = await fetch("/api/reports");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setReports(data.reports);
      if (data.reports.length > 0) setSelected(data.reports[0].key);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load reports");
    } finally {
      setLoading(false);
    }
  }

  function exportCSV(report: MonthReport) {
    const rows = [
      ["Vendor", "Date", "Category", "Total"],
      ...report.bills.map((b) => [
        b.vendor,
        new Date(b.date).toLocaleDateString("en-IN"),
        b.category,
        b.total.toFixed(2),
      ]),
      [],
      ["", "", "Total", report.totalExpenditure.toFixed(2)],
    ];

    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `billify-${report.month}-${report.year}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function exportPDF(report: MonthReport) {
    const { default: jsPDF } = await import("jspdf");
    const { default: autoTable } = await import("jspdf-autotable");

    const doc = new jsPDF();

    doc.setFontSize(18);
    doc.setFont("helvetica", "bold");
    doc.text("Billify - Monthly Report", 14, 22);

    doc.setFontSize(11);
    doc.setFont("helvetica", "normal");
    doc.text(`${report.month} ${report.year}`, 14, 32);
    doc.text(`Total Expenditure: ${report.totalExpenditure.toFixed(2)}`, 14, 40);
    doc.text(`Bills: ${report.billCount}`, 14, 48);

    autoTable(doc, {
      startY: 58,
      head: [["Vendor", "Date", "Category", "Total"]],
      body: report.bills.map((b) => [
        b.vendor,
        new Date(b.date).toLocaleDateString("en-IN"),
        b.category,
        b.total.toFixed(2),
      ]),
      foot: [["", "", "Total", report.totalExpenditure.toFixed(2)]],
      headStyles: { fillColor: [17, 24, 39] },
      footStyles: { fillColor: [243, 244, 246], textColor: [17, 24, 39] },
      styles: { fontSize: 10 },
    });

    // Category breakdown
    const finalY = (doc as jsPDF & { lastAutoTable: { finalY: number } })
      .lastAutoTable.finalY + 10;

    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text("Category Breakdown", 14, finalY);

    autoTable(doc, {
      startY: finalY + 6,
      head: [["Category", "Amount", "Percentage"]],
      body: Object.entries(report.byCategory)
        .sort(([, a], [, b]) => b - a)
        .map(([cat, amt]) => [
          cat,
          amt.toFixed(2),
          `${Math.round((amt / report.totalExpenditure) * 100)}%`,
        ]),
      headStyles: { fillColor: [17, 24, 39] },
      styles: { fontSize: 10 },
    });

    doc.save(`billify-${report.month}-${report.year}.pdf`);
  }

  const currentReport = reports.find((r) => r.key === selected);

  const chartData = [...reports]
    .sort((a, b) => a.key.localeCompare(b.key))
    .slice(-6)
    .map((r) => ({
      label: `${r.month.slice(0, 3)} ${r.year}`,
      total: r.totalExpenditure,
    }));

  if (loading || status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <p className="text-sm text-gray-500">Loading reports...</p>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-2xl mx-auto">

        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">Reports</h1>
            <p className="text-xs text-gray-400 mt-0.5">
              Monthly expenditure breakdown
            </p>
          </div>
          <button
            onClick={() => router.push("/")}
            className="text-sm text-gray-500 hover:text-gray-900"
          >
            Back
          </button>
        </div>

        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-100 rounded-lg">
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}

        {reports.length === 0 && !error && (
          <div className="text-center py-16">
            <p className="text-sm text-gray-400">No bills stored yet.</p>
            <button
              onClick={() => router.push("/")}
              className="mt-3 text-sm text-gray-900 font-medium hover:underline"
            >
              Upload your first bill
            </button>
          </div>
        )}

        {reports.length > 0 && (
          <div className="space-y-6">

            {/* Last 6 months chart */}
            <div className="bg-white border border-gray-100 rounded-xl p-5">
              <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-4">
                Last 6 Months
              </h2>
              <MonthlyChart data={chartData} />
            </div>

            {/* Month selector */}
            <div className="bg-white border border-gray-100 rounded-xl p-5">
              <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
                Select Month
              </h2>
              <div className="flex flex-wrap gap-2">
                {reports.map((r) => (
                  <button
                    key={r.key}
                    onClick={() => setSelected(r.key)}
                    className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-colors ${
                      selected === r.key
                        ? "bg-gray-900 text-white"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                  >
                    {r.month} {r.year}
                  </button>
                ))}
              </div>
            </div>

            {/* Selected month detail */}
            {currentReport && (
              <div className="bg-white border border-gray-100 rounded-xl p-5 space-y-5">
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="text-base font-semibold text-gray-900">
                      {currentReport.month} {currentReport.year}
                    </h2>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {currentReport.billCount} bill{currentReport.billCount !== 1 ? "s" : ""}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xl font-bold text-gray-900">
                      {currentReport.totalExpenditure.toFixed(2)}
                    </p>
                    <p className="text-xs text-gray-400">total spent</p>
                  </div>
                </div>

                {/* Category breakdown */}
                <div>
                  <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
                    By Category
                  </h3>
                  <CategoryBreakdown
                    byCategory={currentReport.byCategory}
                    total={currentReport.totalExpenditure}
                  />
                </div>

                {/* Bills list */}
                <div>
                  <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
                    Bills This Month
                  </h3>
                  <div className="space-y-2">
                    {currentReport.bills.map((bill) => (
                      <div
                        key={bill.id}
                        className="flex justify-between items-center text-sm py-1.5 border-b border-gray-50 last:border-0"
                      >
                        <div>
                          <span className="text-gray-800 font-medium">
                            {bill.vendor}
                          </span>
                          <span className="text-gray-400 text-xs ml-2 capitalize">
                            {bill.category}
                          </span>
                        </div>
                        <span className="text-gray-900 font-medium">
                          {bill.total.toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Export buttons */}
                <div className="flex gap-3 pt-2 border-t border-gray-100">
                  <button
                    onClick={() => exportCSV(currentReport)}
                    className="flex-1 text-sm font-medium text-gray-700 border border-gray-200 rounded-lg py-2 hover:bg-gray-50 transition-colors"
                  >
                    Export CSV
                  </button>
                  <button
                    onClick={() => exportPDF(currentReport)}
                    className="flex-1 text-sm font-medium text-white bg-gray-900 hover:bg-gray-700 rounded-lg py-2 transition-colors"
                  >
                    Export PDF
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
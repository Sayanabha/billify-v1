"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter, useParams } from "next/navigation";
import BillEditor from "@/components/bills/BillEditor";
import { Bill, ParsedBill } from "@/types";

export default function BillDetailPage() {
  const { status } = useSession();
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const [bill, setBill] = useState<Bill | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login");
  }, [status, router]);

useEffect(() => {
  if (status === "authenticated" && id) fetchBill();
}, [status, id, fetchBill]);

  async function fetchBill() {
    try {
      const res = await fetch(`/api/bills/${id}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setBill(data.bill);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load bill");
    } finally {
      setLoading(false);
    }
  }

  async function handleSave(updatedBill: ParsedBill) {
    setIsSaving(true);
    setError("");

    try {
      const res = await fetch(`/api/bills/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedBill),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setBill(data.bill);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setIsSaving(false);
    }
  }

  function billToParsed(bill: Bill): ParsedBill {
    return {
      vendor: bill.vendor,
      date: new Date(bill.date).toISOString().split("T")[0],
      category: bill.category,
      lineItems: bill.lineItems,
      subtotal: bill.subtotal,
      tax: bill.tax,
      total: bill.total,
      rawText: bill.rawText || "",
    };
  }

  if (loading || status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <p className="text-sm text-gray-500">Loading...</p>
      </div>
    );
  }

  if (error && !bill) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <p className="text-sm text-red-500">{error}</p>
          <button
            onClick={() => router.push("/bills")}
            className="mt-3 text-sm text-gray-900 hover:underline"
          >
            Back to bills
          </button>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => router.push("/bills")}
            className="text-sm text-gray-500 hover:text-gray-900"
          >
            Back to bills
          </button>
          {saved && (
            <span className="text-xs text-green-600 font-medium">
              Saved successfully
            </span>
          )}
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-100 rounded-lg">
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}

        {bill && (
          <BillEditor
            initialData={billToParsed(bill)}
            filePath={bill.filePath}
            fileType={bill.fileType}
            onSave={handleSave}
            onCancel={() => router.push("/bills")}
            isSaving={isSaving}
          />
        )}
      </div>
    </main>
  );
}
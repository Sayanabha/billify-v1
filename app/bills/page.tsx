"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import BillCard from "@/components/bills/BillCard";
import { Bill } from "@/types";

export default function BillsPage() {
  const { status } = useSession();
  const router = useRouter();
  const [bills, setBills] = useState<Bill[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login");
  }, [status, router]);

  useEffect(() => {
    if (status === "authenticated") fetchBills();
  }, [status]);

  async function fetchBills() {
    try {
      const res = await fetch("/api/bills");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setBills(data.bills);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load bills");
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this bill? This cannot be undone.")) return;

    try {
      const res = await fetch(`/api/bills/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      setBills((prev) => prev.filter((b) => b.id !== id));
    } catch {
      alert("Failed to delete bill.");
    }
  }

  if (status === "loading" || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <p className="text-sm text-gray-500">Loading bills...</p>
      </div>
    );
  }

  return (
    <main className="max-w-2xl mx-auto px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">All Bills</h1>
          <p className="text-xs text-gray-400 mt-0.5">
            {bills.length} bill{bills.length !== 1 ? "s" : ""} stored
          </p>
        </div>
        <button
          onClick={() => router.push("/")}
          className="text-sm text-gray-500 hover:text-gray-900"
        >
          + Upload new
        </button>
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-100 rounded-lg">
          <p className="text-sm text-red-600">{error}</p>
        </div>
      )}

      {bills.length === 0 && !error && (
        <div className="text-center py-16">
          <p className="text-gray-400 text-sm">No bills yet.</p>
          <button
            onClick={() => router.push("/")}
            className="mt-3 text-sm text-gray-900 font-medium hover:underline"
          >
            Upload your first bill
          </button>
        </div>
      )}

      <div className="space-y-3">
        {bills.map((bill) => (
          <BillCard key={bill.id} bill={bill} onDelete={handleDelete} />
        ))}
      </div>
    </main>
  );
}
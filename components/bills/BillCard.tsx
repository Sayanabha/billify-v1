"use client";

import { Bill } from "@/types";
import { useRouter } from "next/navigation";

interface BillCardProps {
  bill: Bill;
  onDelete: (id: string) => void;
}

const CATEGORY_COLORS: Record<string, string> = {
  utilities: "bg-blue-50 text-blue-700",
  grocery: "bg-green-50 text-green-700",
  restaurant: "bg-orange-50 text-orange-700",
  retail: "bg-purple-50 text-purple-700",
  internet: "bg-cyan-50 text-cyan-700",
  electricity: "bg-yellow-50 text-yellow-700",
  water: "bg-sky-50 text-sky-700",
  gas: "bg-red-50 text-red-700",
  other: "bg-gray-50 text-gray-700",
};

export default function BillCard({ bill, onDelete }: BillCardProps) {
  const router = useRouter();

  const formattedDate = new Date(bill.date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <div className="bg-white border border-gray-100 rounded-xl p-5 hover:border-gray-300 transition-colors">
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-sm font-semibold text-gray-900 truncate">
              {bill.vendor}
            </h3>
            <span
              className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${
                CATEGORY_COLORS[bill.category] || CATEGORY_COLORS.other
              }`}
            >
              {bill.category}
            </span>
          </div>
          <p className="text-xs text-gray-400">{formattedDate}</p>
          <p className="text-xs text-gray-400 mt-1">
            {bill.lineItems.length} line item{bill.lineItems.length !== 1 ? "s" : ""}
          </p>
        </div>

        <div className="text-right ml-4">
          <p className="text-base font-semibold text-gray-900">
            {bill.total.toFixed(2)}
          </p>
          {bill.tax > 0 && (
            <p className="text-xs text-gray-400">Tax: {bill.tax.toFixed(2)}</p>
          )}
        </div>
      </div>

      <div className="flex gap-2 mt-4">
        <button
          onClick={() => router.push(`/bills/${bill.id}`)}
          className="flex-1 text-xs font-medium text-gray-700 border border-gray-200 rounded-lg py-1.5 hover:bg-gray-50 transition-colors"
        >
          View / Edit
        </button>
        <button
          onClick={() => onDelete(bill.id)}
          className="text-xs font-medium text-red-400 border border-red-100 rounded-lg px-3 py-1.5 hover:bg-red-50 transition-colors"
        >
          Delete
        </button>
      </div>
    </div>
  );
}
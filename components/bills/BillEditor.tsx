"use client";

import { useState } from "react";
import { ParsedBill, LineItem, BillCategory } from "@/types";
import { v4 as uuidv4 } from "uuid";

const CATEGORIES: BillCategory[] = [
  "utilities", "grocery", "restaurant", "retail",
  "internet", "electricity", "water", "gas", "other",
];

interface BillEditorProps {
  initialData: ParsedBill;
  filePath: string;
  fileType: string;
  onSave: (bill: ParsedBill) => void;
  onCancel: () => void;
  isSaving: boolean;
}

export default function BillEditor({
  initialData,
  filePath,
  fileType,
  onSave,
  onCancel,
  isSaving,
}: BillEditorProps) {
  const [bill, setBill] = useState<ParsedBill>(initialData);

  function updateField<K extends keyof ParsedBill>(key: K, value: ParsedBill[K]) {
    setBill((prev) => ({ ...prev, [key]: value }));
  }

  function updateLineItem(index: number, field: keyof LineItem, value: string | number) {
    const updated = [...bill.lineItems];
    updated[index] = { ...updated[index], [field]: value };

    if (field === "quantity" || field === "unitPrice") {
      updated[index].total = parseFloat(
        (updated[index].quantity * updated[index].unitPrice).toFixed(2)
      );
    }

    const subtotal = parseFloat(
      updated.reduce((sum, item) => sum + item.total, 0).toFixed(2)
    );

    setBill((prev) => ({
      ...prev,
      lineItems: updated,
      subtotal,
      total: parseFloat((subtotal + prev.tax).toFixed(2)),
    }));
  }

  function addLineItem() {
    const newItem: LineItem = {
      id: uuidv4(),
      description: "",
      quantity: 1,
      unitPrice: 0,
      total: 0,
    };
    setBill((prev) => ({
      ...prev,
      lineItems: [...prev.lineItems, newItem],
    }));
  }

  function removeLineItem(index: number) {
    const updated = bill.lineItems.filter((_, i) => i !== index);
    const subtotal = parseFloat(
      updated.reduce((sum, item) => sum + item.total, 0).toFixed(2)
    );
    setBill((prev) => ({
      ...prev,
      lineItems: updated,
      subtotal,
      total: parseFloat((subtotal + prev.tax).toFixed(2)),
    }));
  }

  function updateTax(value: number) {
    const tax = isNaN(value) ? 0 : value;
    setBill((prev) => ({
      ...prev,
      tax,
      total: parseFloat((prev.subtotal + tax).toFixed(2)),
    }));
  }

  return (
    <div className="bg-white border border-gray-100 rounded-xl p-6 space-y-6">
      <h2 className="text-sm font-semibold text-gray-900 uppercase tracking-wide">
        Edit Bill Details
      </h2>

      {/* Top fields */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">
            Vendor
          </label>
          <input
            type="text"
            value={bill.vendor}
            onChange={(e) => updateField("vendor", e.target.value)}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">
            Date
          </label>
          <input
            type="date"
            value={bill.date}
            onChange={(e) => updateField("date", e.target.value)}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-gray-500 mb-1">
            Category
          </label>
          <select
            value={bill.category}
            onChange={(e) => updateField("category", e.target.value as BillCategory)}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 bg-white"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat.charAt(0).toUpperCase() + cat.slice(1)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Line items */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-xs font-medium text-gray-500">Line Items</label>
          <button
            onClick={addLineItem}
            className="text-xs text-gray-900 font-medium hover:underline"
          >
            + Add item
          </button>
        </div>

        <div className="space-y-2">
          {bill.lineItems.length === 0 && (
            <p className="text-xs text-gray-400 py-2">
              No line items. Add one above or save as-is.
            </p>
          )}

          {bill.lineItems.map((item, index) => (
            <div key={item.id} className="grid grid-cols-12 gap-2 items-center">
              <input
                type="text"
                value={item.description}
                onChange={(e) => updateLineItem(index, "description", e.target.value)}
                placeholder="Description"
                className="col-span-5 border border-gray-200 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-gray-900"
              />
              <input
                type="number"
                value={item.quantity}
                onChange={(e) => updateLineItem(index, "quantity", parseFloat(e.target.value) || 0)}
                placeholder="Qty"
                className="col-span-2 border border-gray-200 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-gray-900"
              />
              <input
                type="number"
                value={item.unitPrice}
                onChange={(e) => updateLineItem(index, "unitPrice", parseFloat(e.target.value) || 0)}
                placeholder="Price"
                className="col-span-2 border border-gray-200 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-gray-900"
              />
              <div className="col-span-2 text-xs text-gray-700 font-medium text-right">
                {item.total.toFixed(2)}
              </div>
              <button
                onClick={() => removeLineItem(index)}
                className="col-span-1 text-gray-300 hover:text-red-400 text-center text-base font-bold"
              >
                x
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Totals */}
      <div className="border-t border-gray-100 pt-4 space-y-2">
        <div className="flex justify-between text-sm">
          <span className="text-gray-500">Subtotal</span>
          <span className="font-medium">{bill.subtotal.toFixed(2)}</span>
        </div>
        <div className="flex justify-between items-center text-sm">
          <span className="text-gray-500">Tax</span>
          <input
            type="number"
            value={bill.tax}
            onChange={(e) => updateTax(parseFloat(e.target.value))}
            className="w-24 border border-gray-200 rounded-lg px-2 py-1 text-xs text-right focus:outline-none focus:ring-2 focus:ring-gray-900"
          />
        </div>
        <div className="flex justify-between text-sm font-semibold border-t border-gray-100 pt-2">
          <span>Total</span>
          <span>{bill.total.toFixed(2)}</span>
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-3 pt-2">
        <button
          onClick={() => onSave(bill)}
          disabled={isSaving}
          className="flex-1 bg-gray-900 hover:bg-gray-700 disabled:bg-gray-400 text-white text-sm font-medium py-2.5 rounded-lg transition-colors"
        >
          {isSaving ? "Saving..." : "Save Bill"}
        </button>
        <button
          onClick={onCancel}
          disabled={isSaving}
          className="flex-1 border border-gray-200 text-gray-700 hover:bg-gray-50 text-sm font-medium py-2.5 rounded-lg transition-colors"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
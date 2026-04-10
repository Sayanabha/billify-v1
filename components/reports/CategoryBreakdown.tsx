"use client";

const CATEGORY_COLORS: Record<string, string> = {
  utilities: "bg-blue-500",
  grocery: "bg-green-500",
  restaurant: "bg-orange-500",
  retail: "bg-purple-500",
  internet: "bg-cyan-500",
  electricity: "bg-yellow-500",
  water: "bg-sky-500",
  gas: "bg-red-500",
  other: "bg-gray-400",
};

interface CategoryBreakdownProps {
  byCategory: Record<string, number>;
  total: number;
}

export default function CategoryBreakdown({
  byCategory,
  total,
}: CategoryBreakdownProps) {
  const entries = Object.entries(byCategory).sort(([, a], [, b]) => b - a);

  if (entries.length === 0) {
    return <p className="text-sm text-gray-400">No category data.</p>;
  }

  return (
    <div className="space-y-2">
      {entries.map(([category, amount]) => {
        const pct = total > 0 ? Math.round((amount / total) * 100) : 0;
        return (
          <div key={category}>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-gray-600 capitalize">{category}</span>
              <span className="text-gray-900 font-medium">
                {amount.toFixed(2)}{" "}
                <span className="text-gray-400">({pct}%)</span>
              </span>
            </div>
            <div className="w-full bg-gray-100 rounded-full h-1.5">
              <div
                className={`h-1.5 rounded-full ${CATEGORY_COLORS[category] || "bg-gray-400"}`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
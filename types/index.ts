export interface LineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface ParsedBill {
  vendor: string;
  date: string;
  category: BillCategory;
  lineItems: LineItem[];
  subtotal: number;
  tax: number;
  total: number;
  rawText: string;
}

export type BillCategory =
  | "utilities"
  | "grocery"
  | "restaurant"
  | "retail"
  | "internet"
  | "electricity"
  | "water"
  | "gas"
  | "other";

export interface Bill {
  id: string;
  vendor: string;
  date: string;
  category: BillCategory;
  lineItems: LineItem[];
  subtotal: number;
  tax: number;
  total: number;
  filePath: string;
  fileType: string;
  createdAt: string;
  updatedAt: string;
}

export interface MonthlyReport {
  month: string;
  year: number;
  totalExpenditure: number;
  billCount: number;
  byCategory: Record<BillCategory, number>;
  bills: Bill[];
}
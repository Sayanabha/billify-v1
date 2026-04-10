"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import UploadZone from "@/components/bills/UploadZone";
import BillEditor from "@/components/bills/BillEditor";
import { ParsedBill } from "@/types";

type Step = "upload" | "edit" | "done";

export default function Home() {
  const { status } = useSession();
  const router = useRouter();

  const [step, setStep] = useState<Step>("upload");
  const [uploadedFile, setUploadedFile] = useState<{
    fileName: string;
    filePath: string;
    rawText: string;
  } | null>(null);
  const [parsedBill, setParsedBill] = useState<ParsedBill | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login");
  }, [status, router]);

  async function handleUploadComplete(data: {
    fileName: string;
    filePath: string;
    rawText: string;
  }) {
    setUploadedFile(data);
    setError("");
    setIsParsing(true);

    try {
      const res = await fetch("/api/bills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawText: data.rawText, action: "parse" }),
      });

      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Parsing failed");

      setParsedBill(result.parsed);
      setStep("edit");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Parsing failed");
    } finally {
      setIsParsing(false);
    }
  }

  async function handleSave(bill: ParsedBill) {
    if (!uploadedFile) return;
    setIsSaving(true);
    setError("");

    try {
      const fileExt = uploadedFile.fileName.split(".").pop() || "unknown";

      const res = await fetch("/api/bills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save",
          parsedBill: bill,
          filePath: uploadedFile.filePath,
          fileType: fileExt,
        }),
      });

      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Save failed");

      setStep("done");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setIsSaving(false);
    }
  }

  function handleReset() {
    setStep("upload");
    setUploadedFile(null);
    setParsedBill(null);
    setError("");
  }

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <p className="text-sm text-gray-500">Loading...</p>
      </div>
    );
  }

  return (
    <main className="max-w-2xl mx-auto px-6 py-8">

      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-100 rounded-lg">
          <p className="text-sm text-red-600">{error}</p>
        </div>
      )}

      {step === "upload" && (
        <div className="space-y-4">
          <div>
            <h2 className="text-base font-semibold text-gray-900 mb-1">
              Upload a bill or receipt
            </h2>
            <p className="text-xs text-gray-400">
              PDF, PNG, JPG or JPEG. OCR extracts the text, AI parses the data.
            </p>
          </div>

          <UploadZone
            onUploadComplete={handleUploadComplete}
            onError={(err) => setError(err)}
          />

          {isParsing && (
            <div className="p-4 bg-white border border-gray-100 rounded-lg flex items-center gap-3">
              <div className="w-4 h-4 border-2 border-gray-900 border-t-transparent rounded-full animate-spin" />
              <p className="text-sm text-gray-600">Parsing bill with AI...</p>
            </div>
          )}
        </div>
      )}

      {step === "edit" && parsedBill && (
        <div className="space-y-4">
          <div>
            <h2 className="text-base font-semibold text-gray-900 mb-1">
              Review and edit
            </h2>
            <p className="text-xs text-gray-400">
              Verify the parsed data before saving. Everything is editable.
            </p>
          </div>

          <BillEditor
            initialData={parsedBill}
            filePath={uploadedFile?.filePath || ""}
            fileType={uploadedFile?.fileName.split(".").pop() || ""}
            onSave={handleSave}
            onCancel={handleReset}
            isSaving={isSaving}
          />
        </div>
      )}

      {step === "done" && (
        <div className="text-center py-20 space-y-4">
          <div className="w-12 h-12 bg-green-50 border border-green-100 rounded-full flex items-center justify-center mx-auto">
            <span className="text-green-600 text-lg font-bold">✓</span>
          </div>
          <h2 className="text-base font-semibold text-gray-900">
            Bill saved
          </h2>
          <p className="text-sm text-gray-400">
            Added to your bills successfully.
          </p>
          <div className="flex gap-3 justify-center pt-2">
            <button
              onClick={handleReset}
              className="text-sm font-medium text-white bg-gray-900 hover:bg-gray-700 px-5 py-2.5 rounded-lg transition-colors"
            >
              Upload another
            </button>
            <button
              onClick={() => router.push("/bills")}
              className="text-sm font-medium text-gray-700 border border-gray-200 hover:bg-gray-50 px-5 py-2.5 rounded-lg transition-colors"
            >
              View all bills
            </button>
          </div>
        </div>
      )}

    </main>
  );
}
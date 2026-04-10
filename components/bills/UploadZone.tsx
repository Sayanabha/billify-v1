"use client";

import { useState, useRef } from "react";

interface UploadZoneProps {
  onUploadComplete: (data: {
    fileName: string;
    filePath: string;
    rawText: string;
  }) => void;
  onError: (error: string) => void;
}

export default function UploadZone({ onUploadComplete, onError }: UploadZoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File) {
    const allowed = ["application/pdf", "image/png", "image/jpeg", "image/jpg"];
    if (!allowed.includes(file.type)) {
      onError("Only PDF, PNG, JPG, and JPEG files are supported.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      onError("File size must be under 10MB.");
      return;
    }

    setIsUploading(true);
    setProgress("Uploading file...");

    try {
      const formData = new FormData();
      formData.append("file", file);

      setProgress("Running OCR, this may take a moment...");

      const response = await fetch("/api/ocr", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Upload failed");
      }

      setProgress("OCR complete.");
      onUploadComplete({
        fileName: data.fileName,
        filePath: data.filePath,
        rawText: data.rawText,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Upload failed";
      onError(message);
    } finally {
      setIsUploading(false);
      setProgress("");
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  }

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      onClick={() => !isUploading && fileInputRef.current?.click()}
      className={`
        border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors duration-150
        ${isDragging ? "border-gray-900 bg-gray-50" : "border-gray-200 hover:border-gray-400"}
        ${isUploading ? "cursor-not-allowed opacity-70" : ""}
      `}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.png,.jpg,.jpeg"
        onChange={handleChange}
        className="hidden"
      />

      {isUploading ? (
        <div className="space-y-3">
          <div className="w-8 h-8 border-2 border-gray-900 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm text-gray-600">{progress}</p>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="text-3xl">+</div>
          <p className="text-sm font-medium text-gray-700">
            Drop a bill or receipt here
          </p>
          <p className="text-xs text-gray-400">
            PDF, PNG, JPG, JPEG up to 10MB
          </p>
        </div>
      )}
    </div>
  );
}
"use client";

import { DragEvent, useRef, useState } from "react";
import { FileText, Upload, X } from "lucide-react";

const MAX_BYTES = 5 * 1024 * 1024;

interface FileDropzoneProps {
  file: File | null;
  onChange: (file: File | null) => void;
}

export function FileDropzone({ file, onChange }: FileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  function accept(candidate: File | undefined) {
    if (!candidate) return;
    if (!/\.(pdf|docx)$/i.test(candidate.name)) {
      setProblem("Choose a PDF or DOCX file.");
      return;
    }
    if (candidate.size > MAX_BYTES) {
      setProblem("That file is larger than 5 MB.");
      return;
    }
    setProblem(null);
    onChange(candidate);
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    accept(event.dataTransfer.files[0]);
  }

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        hidden
        accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        onChange={(e) => {
          accept(e.target.files?.[0]);
          // Lets the same file be chosen again after it is removed or uploaded.
          e.target.value = "";
        }}
      />
      {file ? (
        <div className="flex items-center gap-3 rounded-lg border border-brand/30 bg-brand-soft p-3">
          <FileText className="h-5 w-5 shrink-0 text-brand" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{file.name}</p>
            <p className="text-xs text-muted">{Math.max(1, Math.round(file.size / 1024))} KB</p>
          </div>
          <button
            type="button"
            onClick={() => onChange(null)}
            aria-label="Remove file"
            className="rounded-md p-2 text-muted hover:bg-white hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={`flex w-full flex-col items-center gap-1 rounded-lg border-2 border-dashed px-4 py-7 text-center transition-colors ${
            dragging ? "border-brand bg-brand-soft" : "border-slate-300 bg-paper hover:border-brand"
          }`}
        >
          <Upload className="mb-1 h-5 w-5 text-brand" aria-hidden />
          <span className="text-sm font-semibold">Choose a file or drop it here</span>
          <span className="text-xs text-muted">PDF or DOCX, up to 5 MB</span>
        </button>
      )}
      {problem && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {problem}
        </p>
      )}
    </div>
  );
}

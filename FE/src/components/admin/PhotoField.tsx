"use client";

import { useState } from "react";
import { uploadImage } from "@/lib/api";

export function PhotoField({ value, onChange, onBusy, label = "Photo" }: {
  label?: string;
  value: string | null;
  onChange: (url: string | null) => void;
  onBusy: (busy: boolean) => void;
}) {
  const [message, setMessage] = useState("");

  async function choose(file: File | undefined) {
    if (!file) return;
    setMessage("Uploading...");
    onBusy(true);
    try {
      onChange(await uploadImage(file));
      setMessage("");
    } catch (e) {
      setMessage((e as Error).message);
    }
    onBusy(false);
  }

  return (
    <div className="text-sm">
      <p className="font-medium">{label} (JPG, PNG or WebP, 5 MB at most)</p>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        {value && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt={`Chosen ${label.toLowerCase()}`} className="size-20 rounded-card border border-line object-cover" />
        )}
        <input
          type="file"
          aria-label={`Choose ${label.toLowerCase()}`}
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => { void choose(e.target.files?.[0]); e.target.value = ""; }}
          className="min-h-11 max-w-full"
        />
        {value && (
          <button type="button" onClick={() => onChange(null)} className="btn-text text-danger">
            Remove {label.toLowerCase()}
          </button>
        )}
      </div>
      {message && <p role="status" className="mt-2">{message}</p>}
    </div>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { API_URL } from "@/lib/config";
import type { Dictionary } from "@/lib/i18n";

export function CopyLink({ label, done }: { label: string; done: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(window.location.origin + window.location.pathname);
    setCopied(true);
  }

  return (
    <button type="button" className="btn-secondary" onClick={() => void copy()}>
      {copied ? done : label}
    </button>
  );
}

export function CancelBooking({ token, t }: { token: string; t: Dictionary["booking"] }) {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function cancel() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`${API_URL}/api/bookings/${encodeURIComponent(token)}/cancel`, { method: "POST" });
      if (res.ok || res.status === 409) {
        if (!res.ok) setError(t.errors.tooLate);
        router.refresh();
      } else {
        setError(t.errors.failed);
      }
    } catch {
      setError(t.errors.failed);
    }
    setBusy(false);
    setAsking(false);
  }

  return (
    <div className="mt-6">
      {asking ? (
        <div className="space-y-3">
          <p className="font-medium">{t.cancelAsk}</p>
          <div className="flex flex-wrap justify-center gap-3">
            <button type="button" disabled={busy} className="btn-danger" onClick={() => void cancel()}>{t.yesCancel}</button>
            <button type="button" className="btn-secondary" onClick={() => setAsking(false)}>{t.keep}</button>
          </div>
        </div>
      ) : (
        <button type="button" className="btn-secondary border-danger text-danger" onClick={() => setAsking(true)}>{t.cancel}</button>
      )}
      {error && <p role="alert" className="mt-3 text-danger">{error}</p>}
    </div>
  );
}

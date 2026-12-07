"use client";

import { useState, type FormEvent } from "react";
import { BookingCard } from "@/components/admin/BookingCard";
import { LoadState } from "@/components/admin/LoadState";
import { useAdminData } from "@/components/admin/useAdminData";
import { Alert } from "@/components/ui/Alert";
import { EmptyState } from "@/components/ui/EmptyState";
import { Field } from "@/components/ui/Field";
import { adminDelete, adminSave } from "@/lib/api";
import type { BlockedNumber } from "@/lib/types";

export default function BlockedNumbersPage() {
  const { data, error, reload } = useAdminData<BlockedNumber[]>("/blocked-numbers");
  const [phone, setPhone] = useState("");
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState("");
  const [saved, setSaved] = useState("");

  async function run(action: () => Promise<unknown>, done: string) {
    setMessage("");
    setSaved("");
    try {
      await action();
      await reload();
      setSaved(done);
      return true;
    } catch (e) {
      setMessage((e as Error).message);
      return false;
    }
  }

  async function add(event: FormEvent) {
    event.preventDefault();
    if (await run(() => adminSave("POST", "/blocked-numbers", { phone, reason }), "Number blocked.")) {
      setPhone("");
      setReason("");
    }
  }

  return (
    <>
      <form onSubmit={add} className="card mb-6 flex flex-wrap items-end gap-3">
        <Field label="Phone number" required type="tel" maxLength={20} value={phone} onChange={setPhone} />
        <Field label="Reason (optional)" maxLength={200} value={reason} onChange={setReason} />
        <button type="submit" className="btn-dark">Block number</button>
      </form>
      {message && <div className="mb-4"><Alert type="danger">{message}</Alert></div>}
      {saved && <div className="mb-4"><Alert type="success">{saved}</Alert></div>}
      <LoadState loaded={Boolean(data)} error={error} retry={reload} />
      {data?.length === 0 && <EmptyState title="No numbers are blocked" />}
      <ul className="space-y-4">
        {data?.map((n) => (
          <li key={n.phone} className="card p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-medium">{n.phone}</p>
                <p className="text-sm text-ink-soft">
                  {n.reason ? `${n.reason} · ` : ""}{n.cancelled} cancelled, {n.noShow} no-show
                </p>
              </div>
              <button type="button" className="btn-secondary" aria-label={`Unblock ${n.phone}`} onClick={() => void run(() => adminDelete(`/blocked-numbers/${encodeURIComponent(n.phone)}`), "Number unblocked.")}>
                Unblock
              </button>
            </div>
            {n.upcoming.length > 0 && (
              <div className="mt-3">
                <p className="mb-2 text-sm font-medium text-danger">Upcoming bookings of this number. Cancel them to free the times.</p>
                <ul className="space-y-2">
                  {n.upcoming.map((b) => <BookingCard key={b.id} booking={b} onChanged={reload} />)}
                </ul>
              </div>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { adminGet, adminSave } from "@/lib/api";
import { formatDateTime, formatPrice, todayInSalon } from "@/lib/format";
import type { AdminBooking, SlotResult, StaffMember } from "@/lib/types";
import { adminSlotLabels, SlotPicker } from "../SlotPicker";
import { Badge } from "../ui/Badge";
import { Dialog } from "../ui/Dialog";
import { Field } from "../ui/Field";
import { SelectField } from "../ui/SelectField";

const statusNames = { confirmed: "Confirmed", cancelled: "Cancelled", completed: "Completed", no_show: "No-show" };
const tones = { confirmed: "info", cancelled: "danger", completed: "success", no_show: "warning" } as const;
const small = "btn-secondary px-3";

// onChanged reloads the list. staff is needed only where rescheduling is offered.
export function BookingCard({ booking, staff, onChanged }: {
  booking: AdminBooking;
  staff?: StaffMember[];
  onChanged: () => Promise<void> | void;
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [moving, setMoving] = useState(false);
  const [asking, setAsking] = useState<"cancel" | "block" | null>(null);
  const [reason, setReason] = useState("");
  const started = new Date(booking.startsAt) <= new Date();
  const { history } = booking;

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await action();
      await onChanged();
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  }

  const mark = (status: string) => run(() => adminSave("PUT", `/bookings/${booking.id}/status`, { status }));

  function cancel() {
    setAsking(null);
    void mark("cancelled");
  }

  async function block() {
    setAsking(null);
    setError("");
    try {
      await adminSave("POST", "/blocked-numbers", { phone: booking.phone, reason });
      // Shows that number's upcoming bookings so they can be cancelled.
      router.push("/admin/blocked");
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <li className="card p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-medium">{formatDateTime("en", booking.startsAt)} · {booking.staffName}</p>
          <p>
            {booking.customerName} · <a href={`tel:${booking.phone}`} className="inline-flex min-h-11 items-center underline">{booking.phone}</a>
          </p>
          <p className="text-sm text-ink-soft">
            {booking.services.map((s) => s.nameEn).join(", ")} · {formatPrice("en", booking.totalInr)}
            {booking.source === "admin" && " · added by salon"}
          </p>
          {(history.cancelled > 0 || history.noShow > 0) && (
            <p className="text-sm text-danger">This number: {history.cancelled} cancelled, {history.noShow} no-show</p>
          )}
        </div>
        <p className="flex flex-wrap gap-2">
          <Badge tone={tones[booking.status]}>{statusNames[booking.status]}</Badge>
          {booking.blocked && <Badge tone="danger">Blocked number</Badge>}
        </p>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {booking.status === "confirmed" && staff && (
          <button type="button" className={small} aria-expanded={moving} onClick={() => setMoving((m) => !m)}>Reschedule</button>
        )}
        {booking.status === "confirmed" && (
          <button type="button" disabled={busy} className={small} onClick={() => setAsking("cancel")}>Cancel booking</button>
        )}
        {booking.status !== "cancelled" && started && (
          <>
            {booking.status !== "completed" && (
              <button type="button" disabled={busy} className={small} onClick={() => void mark("completed")}>Completed</button>
            )}
            {booking.status !== "no_show" && (
              <button type="button" disabled={busy} className={small} onClick={() => void mark("no_show")}>No-show</button>
            )}
          </>
        )}
        {!booking.blocked && (
          <button type="button" className={`${small} text-danger`} onClick={() => { setReason(""); setAsking("block"); }}>Block number</button>
        )}
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}

      <Dialog
        open={asking === "cancel"}
        title="Cancel this booking?"
        onClose={() => setAsking(null)}
        actions={<>
          <button type="button" className="btn-secondary" onClick={() => setAsking(null)}>Keep booking</button>
          <button type="button" className="btn-danger" onClick={cancel}>Cancel booking</button>
        </>}
      >
        <p className="text-sm">
          {booking.customerName}, {formatDateTime("en", booking.startsAt)} with {booking.staffName}. The time becomes free.
        </p>
      </Dialog>
      <Dialog
        open={asking === "block"}
        title="Block this number?"
        onClose={() => setAsking(null)}
        actions={<>
          <button type="button" className="btn-secondary" onClick={() => setAsking(null)}>Do not block</button>
          <button type="button" className="btn-danger" onClick={() => void block()}>Block number</button>
        </>}
      >
        <p className="mb-3 text-sm">{booking.phone} will not be able to book online.</p>
        <Field label="Reason (optional)" maxLength={200} value={reason} onChange={setReason} />
      </Dialog>

      {moving && staff && booking.status === "confirmed" && (
        <Reschedule
          booking={booking}
          staff={staff}
          onDone={async () => { setMoving(false); await onChanged(); }}
        />
      )}
    </li>
  );
}

function Reschedule({ booking, staff, onDone }: {
  booking: AdminBooking;
  staff: StaffMember[];
  onDone: () => Promise<void>;
}) {
  const [staffId, setStaffId] = useState(booking.staffId);
  const [date, setDate] = useState(todayInSalon(new Date(booking.startsAt)));
  const [time, setTime] = useState("");
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  async function save() {
    setError("");
    try {
      await adminSave("PUT", `/bookings/${booking.id}/time`, { staffId, date, time });
      await onDone();
    } catch (e) {
      setError((e as Error).message);
      setTime("");
      setAttempt((n) => n + 1);
    }
  }

  return (
    <div className="mt-4 space-y-3 border-t border-line pt-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <SelectField label="New staff member" value={staffId} onChange={(next) => { setStaffId(next); setTime(""); }}>
          {staff.filter((p) => p.active).map((p) => <option key={p.id} value={p.id}>{p.nameEn}</option>)}
        </SelectField>
        <Field label="New date" type="date" min={todayInSalon()} value={date} onChange={(next) => { if (next) { setDate(next); setTime(""); } }} />
      </div>
      <SlotPicker
        lang="en"
        labels={adminSlotLabels}
        queryKey={`${staffId}|${date}|${attempt}`}
        load={() => adminGet<SlotResult>(`/slots?${new URLSearchParams({ bookingId: booking.id, staffId, date })}`)}
        value={time}
        onChange={setTime}
        onDate={(next) => { setDate(next); setTime(""); }}
      />
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <button type="button" disabled={!time} className="btn-dark" onClick={() => void save()}>Save new time</button>
    </div>
  );
}

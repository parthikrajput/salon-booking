"use client";

import { useState, type FormEvent } from "react";
import { adminGet, adminSave } from "@/lib/api";
import { todayInSalon } from "@/lib/format";
import type { Service, SlotResult, StaffMember } from "@/lib/types";
import { adminSlotLabels, SlotPicker } from "../SlotPicker";
import { Field } from "../ui/Field";
import { SelectField } from "../ui/SelectField";
import { EditorPanel } from "./EditorPanel";

// Walk-in and phone bookings.
export function NewBooking({ open, services, staff, onSaved, onClose }: {
  open: boolean;
  services: Service[];
  staff: StaffMember[];
  onSaved: () => Promise<void>;
  onClose: () => void;
}) {
  const [serviceIds, setServiceIds] = useState<string[]>([]);
  const [staffId, setStaffId] = useState("any");
  const [date, setDate] = useState(todayInSalon());
  const [time, setTime] = useState("");
  const [customerName, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const active = staff.filter((p) => p.active);
  const eligible = active.filter((p) => serviceIds.every((id) => p.serviceIds.includes(id)));

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!time) {
      setError("Choose a time.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await adminSave("POST", "/bookings", { serviceIds, staffId, date, time, customerName, phone });
      await onSaved();
      onClose();
    } catch (e) {
      setError((e as Error).message);
      setAttempt((n) => n + 1);
      setBusy(false);
    }
  }

  return (
    <EditorPanel
      open={open}
      title="New walk-in or phone booking"
      saveLabel="Save booking"
      dirty={serviceIds.length > 0 || customerName !== "" || phone !== ""}
      busy={busy}
      error={error}
      onSubmit={submit}
      onClose={onClose}
    >
      <fieldset>
        <legend className="text-sm font-medium">Services</legend>
        {services.filter((s) => s.active).map((s) => (
          <label key={s.id} className="choice text-sm">
            <input
              type="checkbox"
              checked={serviceIds.includes(s.id)}
              onChange={(e) => {
                setServiceIds((ids) => (e.target.checked ? [...ids, s.id] : ids.filter((x) => x !== s.id)));
                setStaffId("any");
                setTime("");
              }}
            />
            {s.nameEn} ({s.durationMin} min)
          </label>
        ))}
      </fieldset>
      <SelectField label="Staff member" value={staffId} onChange={(next) => { setStaffId(next); setTime(""); }}>
        <option value="any">Any available</option>
        {eligible.map((p) => <option key={p.id} value={p.id}>{p.nameEn}</option>)}
      </SelectField>
      <Field label="Date" type="date" required min={todayInSalon()} value={date} onChange={(next) => { if (next) { setDate(next); setTime(""); } }} />
      {serviceIds.length === 0 ? (
        <p className="text-sm text-ink-soft">Choose a service to see free times.</p>
      ) : open && (
        <SlotPicker
          lang="en"
          labels={adminSlotLabels}
          queryKey={`${serviceIds.join(",")}|${staffId}|${date}|${attempt}`}
          load={() => adminGet<SlotResult>(`/slots?${new URLSearchParams({ serviceIds: serviceIds.join(","), staffId, date })}`)}
          value={time}
          onChange={(next) => { setTime(next); setError(""); }}
          onDate={(next) => { setDate(next); setTime(""); }}
        />
      )}
      <Field label="Customer name" required maxLength={60} value={customerName} onChange={setName} />
      <Field label="WhatsApp number" required type="tel" maxLength={20} value={phone} onChange={setPhone} />
    </EditorPanel>
  );
}

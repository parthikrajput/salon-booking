"use client";

import { useState, type FormEvent } from "react";
import { LoadState } from "@/components/admin/LoadState";
import { useAdminData } from "@/components/admin/useAdminData";
import { useUnsavedWarning } from "@/components/admin/useUnsavedWarning";
import { Alert } from "@/components/ui/Alert";
import { Field } from "@/components/ui/Field";
import { adminSave } from "@/lib/api";
import { weekdayName } from "@/lib/format";
import type { DayHours, Timings } from "@/lib/types";

type Holidays = { date: string; reason: string }[];

const defaultDay = (weekday: number): DayHours => ({ weekday, opensAt: "09:00", closesAt: "21:00", closed: false });

export default function TimingsAdminPage() {
  const { data, error, reload } = useAdminData<Timings>("/timings");
  return (
    <>
      <LoadState loaded={Boolean(data)} error={error} retry={reload} />
      {data && <TimingsForm initial={data} />}
    </>
  );
}

function TimingsForm({ initial }: { initial: Timings }) {
  const [hours, setHours] = useState(() =>
    [1, 2, 3, 4, 5, 6, 0].map((d) => initial.hours.find((h) => h.weekday === d) ?? defaultDay(d)),
  );
  const [holidays, setHolidays] = useState<Holidays>(() =>
    initial.holidays.map((h) => ({ date: h.date, reason: h.reason ?? "" })),
  );
  const [saved, setSaved] = useState(initial.hours.length > 0);
  const [message, setMessage] = useState<{ text: string; failed: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [stored, setStored] = useState(() => JSON.stringify({ hours, holidays }));
  const dirty = JSON.stringify({ hours, holidays }) !== stored;
  useUnsavedWarning(dirty);

  // Monday's row is the one copied.
  const copyToAll = () => {
    setMessage(null);
    setHours((all) => all.map((d) => ({ ...all[0]!, weekday: d.weekday })));
  };

  const setDay = (weekday: number, change: Partial<DayHours>) => {
    setMessage(null);
    setHours((all) => all.map((d) => (d.weekday === weekday ? { ...d, ...change } : d)));
  };
  const changeHolidays = (next: (all: Holidays) => Holidays) => {
    setMessage(null);
    setHolidays(next);
  };
  const setHoliday = (index: number, change: Partial<Holidays[number]>) =>
    changeHolidays((all) => all.map((h, i) => (i === index ? { ...h, ...change } : h)));

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      await adminSave("PUT", "/timings", { hours, holidays });
      setSaved(true);
      setStored(JSON.stringify({ hours, holidays }));
      setMessage({ text: "Opening hours saved.", failed: false });
    } catch (e) {
      setMessage({ text: (e as Error).message, failed: true });
    }
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      {!saved && <Alert type="warning">Hours are not saved yet. Check them and press Save.</Alert>}
      <section className="card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl">Business hours</h2>
          <button type="button" className="btn-secondary" onClick={copyToAll}>Copy Monday to all days</button>
        </div>
        {hours.map((day) => {
          const name = weekdayName("en", day.weekday);
          return (
            <fieldset key={day.weekday} className="flex flex-wrap items-end gap-3 border-b border-line pb-4 last:border-0 last:pb-0">
              <legend className="font-medium">{name}</legend>
              <label className="choice text-sm">
                <input type="checkbox" aria-label={`${name} closed`} checked={day.closed} onChange={(e) => setDay(day.weekday, { closed: e.target.checked })} />
                Closed
              </label>
              {!day.closed && (
                <>
                  <Field label="Opens" type="time" required aria-label={`${name} opens`} value={day.opensAt} onChange={(opensAt) => setDay(day.weekday, { opensAt })} />
                  <Field label="Closes" type="time" required aria-label={`${name} closes`} value={day.closesAt} onChange={(closesAt) => setDay(day.weekday, { closesAt })} />
                </>
              )}
            </fieldset>
          );
        })}
      </section>

      <section className="card space-y-3">
        <h2 className="text-xl">Holidays</h2>
        <p className="text-sm text-ink-soft">The salon is closed on these dates. Upcoming dates and reasons are shown on the website.</p>
        {holidays.map((holiday, i) => (
          <div key={i} className="flex flex-wrap items-end gap-3">
            <Field label="Date" type="date" required value={holiday.date} onChange={(date) => setHoliday(i, { date })} />
            <Field label="Reason (optional)" maxLength={120} value={holiday.reason} onChange={(reason) => setHoliday(i, { reason })} />
            <button type="button" className="btn-text text-danger" onClick={() => changeHolidays((all) => all.filter((_, x) => x !== i))}>
              Remove
            </button>
          </div>
        ))}
        <button type="button" className="btn-secondary" onClick={() => changeHolidays((all) => [...all, { date: "", reason: "" }])}>
          Add holiday
        </button>
      </section>

      <div className="sticky bottom-0 space-y-2 border-t border-line bg-admin-bg py-3">
        {message && <Alert type={message.failed ? "danger" : "success"}>{message.text}</Alert>}
        <button type="submit" disabled={busy} aria-busy={busy} className="btn-dark">Save opening hours</button>
      </div>
    </form>
  );
}

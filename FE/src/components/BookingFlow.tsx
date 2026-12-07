"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { API_URL } from "@/lib/config";
import { addDays, formatDate, formatPrice, formatTime, groupByCategory, pick, todayInSalon } from "@/lib/format";
import type { Dictionary, Lang } from "@/lib/i18n";
import type { Site, SlotResult } from "@/lib/types";
import { DatePicker } from "./DatePicker";
import { SlotPicker } from "./SlotPicker";
import { Alert } from "./ui/Alert";
import { Field } from "./ui/Field";
import { Icon } from "./ui/Icon";

const DAYS_AHEAD = 30;
const STEPS = 5;

const choice =
  "choice rounded-card border border-line bg-surface p-3 has-checked:border-brass-deep has-checked:ring-1 has-checked:ring-brass-deep";

export function BookingFlow({ lang, t, services, staff }: {
  lang: Lang;
  t: Dictionary;
  services: Site["services"];
  staff: Site["staff"];
}) {
  const router = useRouter();
  const b = t.booking;
  const today = todayInSalon();
  const [serviceIds, setServiceIds] = useState<string[]>([]);
  const [staffId, setStaffId] = useState("any");
  const [date, setDate] = useState(today);
  const [time, setTime] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // Only phones use steps; a wide screen shows every part at once.
  const [step, setStep] = useState(1);
  const form = useRef<HTMLFormElement>(null);

  const chosen = services.filter((s) => serviceIds.includes(s.id));
  const minutes = chosen.reduce((sum, s) => sum + s.durationMin, 0);
  const total = chosen.reduce((sum, s) => sum + s.priceInr, 0);
  const eligible = staff.filter((p) => serviceIds.every((id) => p.serviceIds.includes(id)));
  const queryKey = `${serviceIds.join(",")}|${staffId}|${date}|${attempt}`;
  const ready = chosen.length > 0 && eligible.length > 0;
  const person = eligible.find((p) => p.id === staffId);
  const onStep = (n: number) => (step === n ? "" : "hidden lg:block");

  function goTo(next: number) {
    setStep(next);
    setError("");
    form.current?.scrollIntoView();
  }

  // What is still missing, checking the parts up to and including the given step.
  function missing(upTo: number): string {
    if (!ready) return chosen.length > 0 ? b.noStaff : b.chooseService;
    if (upTo >= 3 && !time) return b.chooseTime;
    if (upTo >= 4 && (!name.trim() || phone.replace(/\D/g, "").length < 10)) return b.errors.details;
    return "";
  }

  function toggleService(id: string) {
    const next = serviceIds.includes(id) ? serviceIds.filter((x) => x !== id) : [...serviceIds, id];
    setServiceIds(next);
    setTime("");
    setError("");
    const person = staff.find((p) => p.id === staffId);
    if (person && !next.every((x) => person.serviceIds.includes(x))) setStaffId("any");
  }

  async function loadSlots(): Promise<SlotResult> {
    const query = new URLSearchParams({ serviceIds: serviceIds.join(","), staffId, date });
    const res = await fetch(`${API_URL}/api/slots?${query}`, { cache: "no-store" });
    if (!res.ok) throw new Error();
    return res.json();
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const stepping = !window.matchMedia("(min-width: 64rem)").matches && step < STEPS;
    const problem = missing(stepping ? step : STEPS);
    if (problem) {
      setError(problem);
      return;
    }
    if (stepping) {
      goTo(step + 1);
      return;
    }
    setError("");
    setBusy(true);
    try {
      const res = await fetch(`${API_URL}/api/bookings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ serviceIds, staffId, date, time, customerName: name, phone, language: lang }),
      });
      const body = await res.json();
      if (res.ok) {
        router.push(`/booking/${body.token}?new=1`);
        return;
      }
      const messages: Record<string, string> = {
        slot_taken: b.errors.slotTaken,
        blocked: b.errors.blocked,
        limit: b.errors.limit,
        rate: b.errors.rate,
      };
      if (body.code === "slot_taken") {
        setTime("");
        setAttempt((n) => n + 1);
        setStep(3);
      }
      setError(messages[body.code] ?? (res.status === 400 ? b.errors.details : b.errors.failed));
    } catch {
      setError(b.errors.failed);
    }
    setBusy(false);
  }

  return (
    <form ref={form} onSubmit={submit} noValidate className="scroll-mt-4">
      <div className="mb-4 lg:hidden">
        <div className="flex min-h-11 items-center justify-between gap-3 text-sm">
          {step > 1 ? (
            <button type="button" className="btn-text" onClick={() => goTo(step - 1)}><Icon name="back" />{b.back}</button>
          ) : <span />}
          <p aria-live="polite">{b.step} {step} / {STEPS}</p>
        </div>
        <div role="progressbar" aria-label={b.step} aria-valuenow={step} aria-valuemin={0} aria-valuemax={STEPS} className="h-1 rounded-full bg-line">
          <div className="h-full rounded-full bg-brass-deep" style={{ width: `${(step / STEPS) * 100}%` }} />
        </div>
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-2">
        <div className="min-w-0 space-y-8">
          <fieldset className={`min-w-0 ${onStep(1)}`}>
            <legend className="font-serif text-2xl">{b.stepServices}</legend>
            {groupByCategory(services).map(([category, items]) => (
              <div key={category} className="mt-4">
                <h2 className="text-sm tracking-wide text-brass-deep">{pick(lang, category, items[0]!.categoryGu)}</h2>
                <div className="mt-2 grid gap-2">
                  {items.map((s) => (
                    <label key={s.id} className={choice}>
                      <input type="checkbox" checked={serviceIds.includes(s.id)} onChange={() => toggleService(s.id)} />
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium">{pick(lang, s.nameEn, s.nameGu)}</span>
                        <span className="block text-sm text-ink-soft">{s.durationMin} {t.minutes}</span>
                      </span>
                      <span className="font-serif">{formatPrice(lang, s.priceInr)}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </fieldset>

          {chosen.length > 0 && eligible.length === 0 && <Alert type="danger">{b.noStaff}</Alert>}

          {ready && (
            <fieldset className={`min-w-0 ${onStep(2)}`}>
              <legend className="font-serif text-2xl">{b.stepStaff}</legend>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {[{ id: "any", nameEn: b.any, nameGu: null, photoUrl: null }, ...eligible].map((p) => (
                  <label key={p.id} className={choice}>
                    <input type="radio" name="staff" checked={staffId === p.id} onChange={() => { setStaffId(p.id); setTime(""); }} />
                    {p.photoUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.photoUrl} alt="" className="size-12 rounded-full object-cover" />
                    )}
                    <span className="font-medium">{pick(lang, p.nameEn, p.nameGu)}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          <fieldset className={`min-w-0 space-y-4 ${onStep(4)}`}>
            <legend className="mb-4 font-serif text-2xl">{b.stepDetails}</legend>
            <Field label={b.name} required maxLength={60} autoComplete="name" value={name} onChange={setName} />
            <Field label={b.phone} hint={b.phoneHint} required type="tel" inputMode="tel" maxLength={20} autoComplete="tel" value={phone} onChange={setPhone} />
          </fieldset>
        </div>

        <div className="min-w-0 space-y-8">
          <fieldset className={`min-w-0 space-y-4 ${onStep(3)}`}>
            <legend className="mb-4 font-serif text-2xl">{b.stepTime}</legend>
            <DatePicker
              lang={lang}
              label={b.date}
              first={today}
              days={DAYS_AHEAD}
              value={date}
              onChange={(next) => { setDate(next); setTime(""); }}
            />
            {ready ? (
              <SlotPicker
                lang={lang}
                labels={b.slots}
                queryKey={queryKey}
                load={loadSlots}
                value={time}
                onChange={(next) => { setTime(next); setError(""); }}
                onDate={(next) => { setDate(next); setTime(""); }}
              />
            ) : (
              <p className="text-sm text-ink-soft">{b.chooseService}</p>
            )}
          </fieldset>

          <section className={`card ${onStep(5)}`}>
            <h2 className="text-xl">{b.stepReview}</h2>
            <ul className="mt-3 space-y-1 text-sm">
              {chosen.map((s) => (
                <li key={s.id} className="flex justify-between gap-4">
                  <span>{pick(lang, s.nameEn, s.nameGu)}</span>
                  <span>{formatPrice(lang, s.priceInr)}</span>
                </li>
              ))}
            </ul>
            {ready && (
              <p className="mt-3 text-sm text-ink-soft">
                {b.staffLabel}: {person ? pick(lang, person.nameEn, person.nameGu) : b.any}
                <br />
                {formatDate(lang, date)}{time && ` · ${formatTime(lang, time)}`}
                {name.trim() && <><br />{name} · {phone}</>}
              </p>
            )}
            <p className="mt-3 border-t border-line pt-3 font-semibold">
              {b.total}: {formatPrice(lang, total)} · {minutes} {t.minutes}
            </p>
            <p className="text-sm text-ink-soft">{t.payAtSalon}</p>
          </section>
        </div>
      </div>

      <div className="sticky bottom-0 -mx-4 mt-6 space-y-2 border-t border-line bg-surface p-4 sm:mx-0 lg:static lg:border-0 lg:bg-transparent lg:p-0">
        {error && <Alert type="danger">{error}</Alert>}
        {chosen.length > 0 && step < STEPS && (
          <p className="text-sm lg:hidden">{b.total}: {formatPrice(lang, total)} · {minutes} {t.minutes}</p>
        )}
        <button type="submit" disabled={busy} aria-busy={busy} className="btn-primary w-full lg:ml-auto lg:flex lg:w-1/2">
          {busy ? b.booking : (
            <>
              <span className="lg:hidden">{step < STEPS ? b.next : b.confirm}</span>
              <span className="hidden lg:inline">{b.confirm}</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}

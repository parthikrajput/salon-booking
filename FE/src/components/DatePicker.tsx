import { addDays, formatDate, monthShort, weekdayOf, weekdayShort } from "@/lib/format";
import type { Lang } from "@/lib/i18n";

// A row of dates on a phone, a calendar grid on wider screens.
export function DatePicker({ lang, label, first, days, value, onChange }: {
  lang: Lang;
  label: string;
  first: string;
  days: number;
  value: string;
  onChange: (date: string) => void;
}) {
  const dates = Array.from({ length: days + 1 }, (_, i) => addDays(first, i));
  return (
    <div role="group" aria-label={label} className="card p-3">
      <p className="mb-2 font-semibold">{formatDate(lang, value)}</p>
      <div className="flex gap-1 overflow-x-auto p-1 sm:grid sm:grid-cols-7">
        {[0, 1, 2, 3, 4, 5, 6].map((d) => (
          <span key={d} aria-hidden="true" className="hidden text-center text-xs text-ink-soft sm:block">{weekdayShort(lang, d)}</span>
        ))}
        {Array.from({ length: weekdayOf(first) }, (_, i) => <span key={i} className="hidden sm:block" />)}
        {dates.map((date, i) => (
          <button
            key={date}
            type="button"
            aria-pressed={value === date}
            aria-label={formatDate(lang, date)}
            onClick={() => onChange(date)}
            className="flex min-h-14 min-w-14 shrink-0 flex-col items-center justify-center rounded-control text-sm hover:bg-charcoal/5 aria-pressed:bg-charcoal aria-pressed:text-ivory sm:min-h-11 sm:min-w-0"
          >
            <span aria-hidden="true" className="text-xs sm:hidden">{weekdayShort(lang, weekdayOf(date))}</span>
            <span>{Number(date.slice(8))}</span>
            <span aria-hidden="true" className={`text-xs ${i === 0 || date.endsWith("-01") ? "" : "sm:hidden"}`}>{monthShort(lang, date)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

import { formatDate, formatTime, weekdayName } from "@/lib/format";
import type { Dictionary, Lang } from "@/lib/i18n";
import type { Timings } from "@/lib/types";

// Week shown from Monday.
const order = [1, 2, 3, 4, 5, 6, 0];

export function OpeningHours({ lang, t, hours, holidays }: Timings & { lang: Lang; t: Dictionary }) {
  if (hours.length === 0) return null;
  return (
    <section className="card mx-auto w-full max-w-md">
      <h2 className="mb-4 text-2xl">{t.openingHours}</h2>
      <dl className="text-sm">
        {order.map((weekday) => {
          const day = hours.find((h) => h.weekday === weekday);
          if (!day) return null;
          return (
            <div key={weekday} className="flex justify-between gap-4 border-t border-line py-2">
              <dt>{weekdayName(lang, weekday)}</dt>
              <dd className={day.closed ? "text-danger" : "text-ink-soft"}>
                {day.closed ? t.closed : `${formatTime(lang, day.opensAt)} – ${formatTime(lang, day.closesAt)}`}
              </dd>
            </div>
          );
        })}
      </dl>
      {holidays.length > 0 && (
        <>
          <h3 className="mt-6 text-lg">{t.holidays}</h3>
          <ul className="mt-2 space-y-1 text-sm text-ink-soft">
            {holidays.map((h) => (
              <li key={h.date}>{formatDate(lang, h.date)}{h.reason ? ` · ${h.reason}` : ""}</li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

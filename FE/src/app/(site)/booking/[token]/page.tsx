import type { Metadata } from "next";
import Link from "next/link";
import { CancelBooking, CopyLink } from "@/components/BookingActions";
import { Alert, type Status } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { API_URL } from "@/lib/config";
import { formatDateTime, formatPrice, pick } from "@/lib/format";
import { getDictionary } from "@/lib/lang";
import type { PublicBooking } from "@/lib/types";

// The link is the key to the booking: keep it out of search results and referrers.
export const metadata: Metadata = { robots: { index: false, follow: false }, referrer: "no-referrer" };

const tones: Record<PublicBooking["status"], Status> = {
  confirmed: "success", completed: "info", cancelled: "danger", no_show: "warning",
};

async function getBooking(token: string): Promise<PublicBooking | "missing" | "error"> {
  try {
    const res = await fetch(`${API_URL}/api/bookings/${encodeURIComponent(token)}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (res.status === 404) return "missing";
    return res.ok ? await res.json() : "error";
  } catch {
    return "error";
  }
}

export default async function BookingPage({ params, searchParams }: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ new?: string }>;
}) {
  const { token } = await params;
  const isNew = (await searchParams).new === "1";
  const { lang, t } = await getDictionary();
  const b = t.booking;
  const booking = await getBooking(token);

  if (typeof booking === "string") {
    return (
      <div className="container-page py-20 text-center">
        <p role="alert">{booking === "missing" ? b.notFound : t.unavailable}</p>
        <Link href="/" className="btn-dark mt-8">{t.backHome}</Link>
      </div>
    );
  }

  return (
    <div className="container-page py-12 text-center">
      <h1 className="mb-6 text-title">{b.yourBooking}</h1>
      {isNew && booking.status === "confirmed" && (
        <div className="mx-auto mb-6 max-w-md text-left"><Alert type="success">{b.saved}</Alert></div>
      )}
      <div className="card mx-auto max-w-md">
        <Badge tone={tones[booking.status]}>{b.status[booking.status]}</Badge>
        <p className="mt-2 font-serif text-2xl">{formatDateTime(lang, booking.startsAt)}</p>
        <p className="mt-1 text-ink-soft">{booking.customerName} · {b.with} {pick(lang, booking.staffName, booking.staffNameGu)}</p>
        <ul className="mt-5 space-y-2 border-t border-line pt-4 text-left text-sm">
          {booking.services.map((s, i) => (
            <li key={i} className="flex justify-between gap-4">
              <span>{pick(lang, s.nameEn, s.nameGu)} ({s.durationMin} {t.minutes})</span>
              <span>{formatPrice(lang, s.priceInr)}</span>
            </li>
          ))}
          <li className="flex justify-between gap-4 border-t border-line pt-2 font-semibold">
            <span>{b.total}</span>
            <span>{formatPrice(lang, booking.totalInr)}</span>
          </li>
        </ul>
        <p className="mt-3 text-sm text-ink-soft">{t.payAtSalon}</p>
        {booking.canCancel && <CancelBooking token={token} t={b} />}
      </div>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <CopyLink label={b.copy} done={b.copied} />
        <Link href="/" className="btn-dark">{t.backHome}</Link>
      </div>
    </div>
  );
}

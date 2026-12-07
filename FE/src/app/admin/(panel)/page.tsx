"use client";

import Link from "next/link";
import { BookingCard } from "@/components/admin/BookingCard";
import { LoadState } from "@/components/admin/LoadState";
import { PageHeading } from "@/components/admin/PageHeading";
import { useAdminData } from "@/components/admin/useAdminData";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatDateTime } from "@/lib/format";
import type { AdminBooking, Dashboard } from "@/lib/types";

const messageNames: Record<Dashboard["failed"][number]["kind"], string> = {
  confirmation: "Confirmation",
  reminder_2h: "2 hour reminder",
  reminder_30m: "30 minute reminder",
  cancellation: "Cancellation message",
  owner_new: "New booking alert to you",
  owner_cancel: "Cancellation alert to you",
};

export default function DashboardPage() {
  const { data, error, reload } = useAdminData<Dashboard>("/dashboard");

  const list = (items: AdminBooking[], empty: string) =>
    items.length === 0 ? (
      <EmptyState title={empty} />
    ) : (
      <ul className="space-y-3">
        {items.map((b) => <BookingCard key={b.id} booking={b} onChanged={reload} />)}
      </ul>
    );

  return (
    <>
      <PageHeading action={<Link href="/admin/bookings" className="btn-dark">All bookings</Link>} />
      <LoadState loaded={Boolean(data)} error={error} retry={reload} />
      {data && (
        <div className="space-y-8">
          <dl className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {[
              ["Today", data.today.length],
              ["Next 7 days", data.upcoming.length],
              ["Completed today", data.today.filter((b) => b.status === "completed").length],
              ["Failed messages", data.failedMessages],
            ].map(([label, value]) => (
              <div key={label} className="card p-4">
                <dt className="text-sm text-ink-soft">{label}</dt>
                <dd className="text-title font-semibold">{value}</dd>
              </div>
            ))}
          </dl>

          {data.failed.length > 0 && (
            <section>
              <h2 className="mb-1 text-xl">Failed messages</h2>
              <p className="mb-3 text-sm text-ink-soft">These were not delivered. Call the customer if needed.</p>
              <ul className="space-y-3">
                {data.failed.map((m) => (
                  <li key={m.id} className="card p-4">
                    <p className="font-medium">{messageNames[m.kind]} · {formatDateTime("en", m.startsAt)}</p>
                    <p>
                      {m.customerName} · <a href={`tel:${m.phone}`} className="inline-flex min-h-11 items-center underline">{m.phone}</a>
                    </p>
                    {m.error && <p className="text-sm break-words text-danger">{m.error}</p>}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className="grid items-start gap-6 xl:grid-cols-[3fr_2fr]">
            <section>
              <h2 className="mb-3 text-xl">Today</h2>
              {list(data.today, "No bookings today.")}
            </section>
            <section>
              <h2 className="mb-3 text-xl">Upcoming</h2>
              {list(data.upcoming, "Nothing in the next 7 days.")}
            </section>
          </div>

          {data.perStaff.length > 0 && (
            <section className="card overflow-x-auto p-4">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-ink-soft">
                    <th scope="col" className="py-1 font-medium">Staff member</th>
                    <th scope="col" className="font-medium">Today</th>
                    <th scope="col" className="font-medium">Next 7 days</th>
                  </tr>
                </thead>
                <tbody>
                  {data.perStaff.map((p) => (
                    <tr key={p.id} className="border-t border-line">
                      <td className="py-2">{p.name}</td>
                      <td>{p.today}</td>
                      <td>{p.upcoming}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}
        </div>
      )}
    </>
  );
}

"use client";

import { useState } from "react";
import { BookingCard } from "@/components/admin/BookingCard";
import { LoadState } from "@/components/admin/LoadState";
import { NewBooking } from "@/components/admin/NewBooking";
import { PageHeading } from "@/components/admin/PageHeading";
import { useAdminData } from "@/components/admin/useAdminData";
import { Alert } from "@/components/ui/Alert";
import { EmptyState } from "@/components/ui/EmptyState";
import { Field } from "@/components/ui/Field";
import { SelectField } from "@/components/ui/SelectField";
import { todayInSalon } from "@/lib/format";
import type { AdminBooking, Service, StaffMember } from "@/lib/types";

export default function BookingsAdminPage() {
  const [filter, setFilter] = useState(() => ({ from: todayInSalon(), to: "", staffId: "", status: "", phone: "" }));
  const [adding, setAdding] = useState(false);
  // A new number gives each new booking an empty form.
  const [formNumber, setFormNumber] = useState(0);
  const [saved, setSaved] = useState("");
  const bookings = useAdminData<AdminBooking[]>(`/bookings?${new URLSearchParams(filter)}`);
  const staff = useAdminData<StaffMember[]>("/staff");
  const services = useAdminData<Service[]>("/services");
  const set = (change: Partial<typeof filter>) => setFilter((f) => ({ ...f, ...change }));
  const error = bookings.error || staff.error || services.error;

  function add() {
    setSaved("");
    setFormNumber((n) => n + 1);
    setAdding(true);
  }

  return (
    <>
      <PageHeading
        action={<button type="button" className="btn-dark" disabled={!staff.data || !services.data} onClick={add}>Add booking</button>}
      />
      {saved && <div className="mb-4"><Alert type="success">{saved}</Alert></div>}
      {staff.data && services.data && (
        <NewBooking
          key={formNumber}
          open={adding}
          services={services.data}
          staff={staff.data}
          onSaved={async () => { await bookings.reload(); setSaved("Booking saved."); }}
          onClose={() => setAdding(false)}
        />
      )}

      <div className="card mb-4 grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-5">
        <Field label="From" type="date" value={filter.from} onChange={(from) => set({ from })} />
        <Field label="To" type="date" value={filter.to} onChange={(to) => set({ to })} />
        <SelectField label="Staff" value={filter.staffId} onChange={(staffId) => set({ staffId })}>
          <option value="">All staff</option>
          {staff.data?.map((p) => <option key={p.id} value={p.id}>{p.nameEn}</option>)}
        </SelectField>
        <SelectField label="Status" value={filter.status} onChange={(status) => set({ status })}>
          <option value="">All</option>
          <option value="confirmed">Confirmed</option>
          <option value="completed">Completed</option>
          <option value="no_show">No-show</option>
          <option value="cancelled">Cancelled</option>
        </SelectField>
        <Field label="Phone number" type="search" value={filter.phone} onChange={(phone) => set({ phone })} />
      </div>

      <LoadState
        loaded={Boolean(bookings.data)}
        error={error}
        retry={() => Promise.all([bookings.reload(), staff.reload(), services.reload()])}
      />
      {bookings.data?.length === 0 && <EmptyState title="No bookings match" text="Change the dates or filters above." />}
      {bookings.data?.length === 300 && <p className="mb-3 text-sm">Showing the first 300. Narrow the dates to see others.</p>}
      <ul className="space-y-3">
        {bookings.data?.map((b) => <BookingCard key={b.id} booking={b} staff={staff.data ?? undefined} onChanged={bookings.reload} />)}
      </ul>
    </>
  );
}

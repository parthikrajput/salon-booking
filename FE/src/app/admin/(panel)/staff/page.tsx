"use client";

import { useState, type FormEvent } from "react";
import { DataList } from "@/components/admin/DataList";
import { EditorPanel } from "@/components/admin/EditorPanel";
import { LoadState } from "@/components/admin/LoadState";
import { PageHeading } from "@/components/admin/PageHeading";
import { PhotoField } from "@/components/admin/PhotoField";
import { useAdminData } from "@/components/admin/useAdminData";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Field } from "@/components/ui/Field";
import { adminSave } from "@/lib/api";
import { weekdayName } from "@/lib/format";
import type { Service, StaffMember } from "@/lib/types";

type Form = Omit<StaffMember, "id" | "nameGu"> & { id: string | null; nameGu: string };

const empty: Form = {
  id: null, nameEn: "", nameGu: "", photoUrl: null, active: true,
  weeklyOff: [], serviceIds: [], leaves: [],
};

const toggle = <T,>(list: T[], item: T) =>
  list.includes(item) ? list.filter((x) => x !== item) : [...list, item];

export default function StaffAdminPage() {
  const staff = useAdminData<StaffMember[]>("/staff");
  const services = useAdminData<Service[]>("/services");
  const [form, setForm] = useState<Form | null>(null);
  const [initial, setInitial] = useState("");
  // Kept so the panel keeps its title while it closes.
  const [title, setTitle] = useState("");
  const [saved, setSaved] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (change: Partial<Form>) => setForm((f) => (f ? { ...f, ...change } : f));
  const open = (next: Form) => {
    setForm(next);
    setInitial(JSON.stringify(next));
    setTitle(next.id ? "Edit staff member" : "New staff member");
    setMessage("");
    setSaved("");
  };
  const dirty = form !== null && JSON.stringify(form) !== initial;
  const setLeave = (index: number, change: Partial<Form["leaves"][number]>) =>
    setForm((f) => f && { ...f, leaves: f.leaves.map((l, i) => (i === index ? { ...l, ...change } : l)) });

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!form) return;
    setBusy(true);
    setMessage("");
    const { id, ...values } = form;
    try {
      await adminSave(id ? "PUT" : "POST", id ? `/staff/${id}` : "/staff", values);
      await staff.reload();
      setForm(null);
      setSaved("Staff member saved.");
    } catch (e) {
      setMessage((e as Error).message);
    }
    setBusy(false);
  }

  const error = staff.error || services.error;
  const serviceNames = (ids: string[]) =>
    services.data?.filter((s) => ids.includes(s.id)).map((s) => s.nameEn).join(", ") || "No services chosen";

  const status = (p: StaffMember) => <Badge tone={p.active ? "success" : "neutral"}>{p.active ? "Active" : "Disabled"}</Badge>;
  const add = <button type="button" className="btn-dark" onClick={() => open(empty)}>Add staff member</button>;

  return (
    <>
      <PageHeading action={add} />
      {saved && <div className="mb-4"><Alert type="success">{saved}</Alert></div>}
      <LoadState loaded={Boolean(staff.data)} error={error} retry={() => Promise.all([staff.reload(), services.reload()])} />

      <EditorPanel
        open={form !== null}
        title={title}
        saveLabel="Save staff member"
        dirty={dirty}
        busy={busy}
        error={message}
        onSubmit={submit}
        onClose={() => setForm(null)}
      >
        {form && (
          <>
            <Field label="Name (English)" required value={form.nameEn} onChange={(nameEn) => set({ nameEn })} />
            <Field label="Name (Gujarati, optional)" lang="gu" value={form.nameGu} onChange={(nameGu) => set({ nameGu })} />
            <PhotoField value={form.photoUrl} onChange={(photoUrl) => set({ photoUrl })} onBusy={setBusy} />

          <fieldset>
            <legend className="text-sm font-medium">Services this person does</legend>
            {services.data?.length === 0 && <p className="text-sm text-ink-soft">Add services first.</p>}
            <div className="flex flex-wrap gap-x-5">
              {services.data?.map((s) => (
                <label key={s.id} className="choice text-sm">
                  <input type="checkbox" checked={form.serviceIds.includes(s.id)} onChange={() => set({ serviceIds: toggle(form.serviceIds, s.id) })} />
                  {s.nameEn}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="text-sm font-medium">Weekly off</legend>
            <div className="flex flex-wrap gap-x-5">
              {[1, 2, 3, 4, 5, 6, 0].map((day) => (
                <label key={day} className="choice text-sm">
                  <input type="checkbox" checked={form.weeklyOff.includes(day)} onChange={() => set({ weeklyOff: toggle(form.weeklyOff, day) })} />
                  {weekdayName("en", day)}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="space-y-3">
            <legend className="text-sm font-medium">Leave</legend>
            {form.leaves.map((leave, i) => (
              <div key={i} className="flex flex-wrap items-end gap-3">
                <Field label="From" type="date" required value={leave.startDate} onChange={(startDate) => setLeave(i, { startDate })} />
                <Field label="To" type="date" required min={leave.startDate} value={leave.endDate} onChange={(endDate) => setLeave(i, { endDate })} />
                <button type="button" className="btn-text text-danger" onClick={() => set({ leaves: form.leaves.filter((_, x) => x !== i) })}>
                  Remove
                </button>
              </div>
            ))}
            <button type="button" className="btn-secondary" onClick={() => set({ leaves: [...form.leaves, { startDate: "", endDate: "" }] })}>
              Add leave
            </button>
          </fieldset>

          <label className="choice text-sm">
            <input type="checkbox" role="switch" checked={form.active} onChange={(e) => set({ active: e.target.checked })} />
            Active (can take bookings)
          </label>
          </>
        )}
      </EditorPanel>

      {staff.data?.length === 0 && <EmptyState title="No staff yet" text="Add your first staff member." action={add} />}
      <DataList
        rows={staff.data ?? []}
        rowKey={(p) => p.id}
        columns={[
          { header: "Name", cell: (p) => p.nameEn },
          { header: "Services", cell: (p) => serviceNames(p.serviceIds) },
          { header: "Weekly off", cell: (p) => p.weeklyOff.map((d) => weekdayName("en", d)).join(", ") || "None" },
          { header: "Status", cell: status },
        ]}
        action={(p) => (
          <button type="button" className="btn-secondary px-4" aria-label={`Edit ${p.nameEn}`} onClick={() => open({ ...p, nameGu: p.nameGu ?? "" })}>Edit</button>
        )}
      />
    </>
  );
}

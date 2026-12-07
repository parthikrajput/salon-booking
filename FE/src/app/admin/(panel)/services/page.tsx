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
import type { Service } from "@/lib/types";

// Numbers stay text while typing.
type Form = {
  id: string | null;
  nameEn: string;
  nameGu: string;
  categoryEn: string;
  categoryGu: string;
  priceInr: string;
  durationMin: string;
  photoUrl: string | null;
  active: boolean;
};

const empty: Form = {
  id: null, nameEn: "", nameGu: "", categoryEn: "", categoryGu: "",
  priceInr: "", durationMin: "30", photoUrl: null, active: true,
};

const toForm = (s: Service): Form => ({
  ...s,
  nameGu: s.nameGu ?? "",
  categoryGu: s.categoryGu ?? "",
  priceInr: String(s.priceInr),
  durationMin: String(s.durationMin),
});

export default function ServicesAdminPage() {
  const { data, error, reload } = useAdminData<Service[]>("/services");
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
    setTitle(next.id ? "Edit service" : "New service");
    setMessage("");
    setSaved("");
  };
  const dirty = form !== null && JSON.stringify(form) !== initial;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!form) return;
    setBusy(true);
    setMessage("");
    const { id, ...values } = form;
    try {
      await adminSave(id ? "PUT" : "POST", id ? `/services/${id}` : "/services", {
        ...values,
        priceInr: Number(values.priceInr),
        durationMin: Number(values.durationMin),
      });
      await reload();
      setForm(null);
      setSaved("Service saved.");
    } catch (e) {
      setMessage((e as Error).message);
    }
    setBusy(false);
  }

  const categories = [...new Set(data?.map((s) => s.categoryEn))];

  const status = (s: Service) => <Badge tone={s.active ? "success" : "neutral"}>{s.active ? "Shown" : "Hidden"}</Badge>;
  const add = <button type="button" className="btn-dark" onClick={() => open(empty)}>Add service</button>;

  return (
    <>
      <PageHeading action={add} />
      {saved && <div className="mb-4"><Alert type="success">{saved}</Alert></div>}
      <LoadState loaded={Boolean(data)} error={error} retry={reload} />

      <EditorPanel
        open={form !== null}
        title={title}
        saveLabel="Save service"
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
            <Field label="Category (English)" required list="categories" value={form.categoryEn} onChange={(categoryEn) => set({ categoryEn })} />
            <Field label="Category (Gujarati, optional)" lang="gu" value={form.categoryGu} onChange={(categoryGu) => set({ categoryGu })} />
            <datalist id="categories">{categories.map((c) => <option key={c} value={c} />)}</datalist>
            <Field label="Price (₹)" required type="number" min={0} step={1} value={form.priceInr} onChange={(priceInr) => set({ priceInr })} />
            <Field label="Duration (minutes)" required type="number" min={5} max={480} step={5} value={form.durationMin} onChange={(durationMin) => set({ durationMin })} />
            <PhotoField value={form.photoUrl} onChange={(photoUrl) => set({ photoUrl })} onBusy={setBusy} />
          <label className="choice text-sm">
            <input type="checkbox" role="switch" checked={form.active} onChange={(e) => set({ active: e.target.checked })} />
            Show on the website
          </label>
          </>
        )}
      </EditorPanel>

      {data?.length === 0 && <EmptyState title="No services yet" text="Add your first service." action={add} />}
      <DataList
        rows={data ?? []}
        rowKey={(s) => s.id}
        columns={[
          { header: "Name", cell: (s) => s.nameEn },
          { header: "Category", cell: (s) => s.categoryEn },
          { header: "Price", cell: (s) => `₹${s.priceInr}` },
          { header: "Time", cell: (s) => `${s.durationMin} min` },
          { header: "Status", cell: status },
        ]}
        action={(s) => (
          <button type="button" className="btn-secondary px-4" aria-label={`Edit ${s.nameEn}`} onClick={() => open(toForm(s))}>Edit</button>
        )}
      />
    </>
  );
}

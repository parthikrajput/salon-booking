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
import { TextAreaField } from "@/components/ui/TextAreaField";
import { adminSave } from "@/lib/api";
import { addDays, formatDate, todayInSalon } from "@/lib/format";
import type { Offer } from "@/lib/types";

type Form = {
  id: string | null;
  titleEn: string;
  titleGu: string;
  descriptionEn: string;
  descriptionGu: string;
  imageUrl: string | null;
  startsOn: string;
  endsOn: string;
  active: boolean;
};

const empty = (): Form => ({
  id: null, titleEn: "", titleGu: "", descriptionEn: "", descriptionGu: "",
  imageUrl: null, startsOn: todayInSalon(), endsOn: addDays(todayInSalon(), 30), active: true,
});

const toForm = (o: Offer): Form => ({ ...o, titleGu: o.titleGu ?? "", descriptionGu: o.descriptionGu ?? "" });

// Why an offer is or is not on the website today.
function state(offer: Offer): string {
  if (!offer.active) return "Hidden";
  const today = todayInSalon();
  if (offer.endsOn < today) return "Ended";
  return offer.startsOn > today ? "Not started yet" : "On the website";
}

export default function OffersAdminPage() {
  const { data, error, reload } = useAdminData<Offer[]>("/offers");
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
    setTitle(next.id ? "Edit offer" : "New offer");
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
      await adminSave(id ? "PUT" : "POST", id ? `/offers/${id}` : "/offers", values);
      await reload();
      setForm(null);
      setSaved("Offer saved.");
    } catch (e) {
      setMessage((e as Error).message);
    }
    setBusy(false);
  }

  const status = (o: Offer) => {
    const text = state(o);
    return <Badge tone={text === "On the website" ? "success" : text === "Not started yet" ? "info" : "neutral"}>{text}</Badge>;
  };
  const add = <button type="button" className="btn-dark" onClick={() => open(empty())}>Add offer</button>;

  return (
    <>
      <PageHeading note="Offers are shown on the website. They do not change booking prices." action={add} />
      {saved && <div className="mb-4"><Alert type="success">{saved}</Alert></div>}
      <LoadState loaded={Boolean(data)} error={error} retry={reload} />

      <EditorPanel
        open={form !== null}
        title={title}
        saveLabel="Save offer"
        dirty={dirty}
        busy={busy}
        error={message}
        onSubmit={submit}
        onClose={() => setForm(null)}
      >
        {form && (
          <>
            <Field label="Title (English)" required maxLength={80} value={form.titleEn} onChange={(titleEn) => set({ titleEn })} />
            <Field label="Title (Gujarati, optional)" lang="gu" maxLength={80} value={form.titleGu} onChange={(titleGu) => set({ titleGu })} />
            <TextAreaField label="Description (English, optional)" rows={4} maxLength={600} value={form.descriptionEn} onChange={(descriptionEn) => set({ descriptionEn })} />
            <TextAreaField label="Description (Gujarati, optional)" rows={4} lang="gu" maxLength={600} value={form.descriptionGu} onChange={(descriptionGu) => set({ descriptionGu })} />
            <Field label="First day" required type="date" value={form.startsOn} onChange={(startsOn) => set({ startsOn })} />
            <Field label="Last day" required type="date" min={form.startsOn} value={form.endsOn} onChange={(endsOn) => set({ endsOn })} />
            <PhotoField label="Image" value={form.imageUrl} onChange={(imageUrl) => set({ imageUrl })} onBusy={setBusy} />
          <label className="choice text-sm">
            <input type="checkbox" role="switch" checked={form.active} onChange={(e) => set({ active: e.target.checked })} />
            Show on the website during these dates
          </label>
          </>
        )}
      </EditorPanel>

      {data?.length === 0 && <EmptyState title="No offers yet" text="Add an offer to show it on the website." action={add} />}
      <DataList
        rows={data ?? []}
        rowKey={(o) => o.id}
        columns={[
          { header: "Title", cell: (o) => o.titleEn },
          { header: "Dates", cell: (o) => `${formatDate("en", o.startsOn)} to ${formatDate("en", o.endsOn)}` },
          { header: "Status", cell: status },
        ]}
        action={(o) => (
          <button type="button" className="btn-secondary px-4" aria-label={`Edit ${o.titleEn}`} onClick={() => open(toForm(o))}>Edit</button>
        )}
      />
    </>
  );
}

"use client";

import { useState, type FormEvent } from "react";
import { LoadState } from "@/components/admin/LoadState";
import { PhotoField } from "@/components/admin/PhotoField";
import { useAdminData } from "@/components/admin/useAdminData";
import { useUnsavedWarning } from "@/components/admin/useUnsavedWarning";
import { Alert } from "@/components/ui/Alert";
import { Field } from "@/components/ui/Field";
import { TextAreaField } from "@/components/ui/TextAreaField";
import { adminSave, uploadImage } from "@/lib/api";
import type { GalleryImage, SiteContent } from "@/lib/types";

type Content = SiteContent & { gallery: GalleryImage[] };
const MAX_PHOTOS = 60;

export default function ContentAdminPage() {
  const { data, error, reload } = useAdminData<Content>("/content");

  return (
    <>
      <LoadState loaded={Boolean(data)} error={error} retry={reload} />
      {data && <ContentForm initial={data} />}
    </>
  );
}

function ContentForm({ initial }: { initial: Content }) {
  const [form, setForm] = useState(initial);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [stored, setStored] = useState(() => JSON.stringify(initial));
  useUnsavedWarning(JSON.stringify(form) !== stored);

  const change = (next: (f: Content) => Content) => { setForm(next); setMessage(""); };
  const set = (key: keyof SiteContent, value: string | null) => change((f) => ({ ...f, [key]: value }));
  const setPhotos = (next: (list: GalleryImage[]) => GalleryImage[]) =>
    change((f) => ({ ...f, gallery: next(f.gallery) }));

  const text = (key: keyof SiteContent, label: string, maxLength: number, extra: { lang?: string; type?: string } = {}) => (
    <Field {...extra} label={label} maxLength={maxLength} value={form[key] ?? ""} onChange={(v) => set(key, v)} />
  );
  const area = (key: keyof SiteContent, label: string, maxLength: number, lang?: string) => (
    <TextAreaField label={label} rows={4} lang={lang} maxLength={maxLength} value={form[key] ?? ""} onChange={(v) => set(key, v)} />
  );

  async function addPhotos(files: File[]) {
    setBusy(true);
    setFailed(false);
    try {
      for (const file of files.slice(0, MAX_PHOTOS - form.gallery.length)) {
        setMessage(`Uploading ${file.name}...`);
        const imageUrl = await uploadImage(file);
        setForm((f) => ({ ...f, gallery: [...f.gallery, { imageUrl, captionEn: null, captionGu: null }] }));
      }
      setMessage(files.length > 0 ? "Photos added. Press Save to publish them." : "");
    } catch (e) {
      setFailed(true);
      setMessage((e as Error).message);
    }
    setBusy(false);
  }

  const move = (from: number, to: number) => setPhotos((list) => {
    const next = [...list];
    next.splice(to, 0, ...next.splice(from, 1));
    return next;
  });

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setFailed(false);
    setMessage("");
    try {
      await adminSave("PUT", "/content", form);
      setStored(JSON.stringify(form));
      setMessage("Saved. The website now shows these details.");
    } catch (e) {
      setFailed(true);
      setMessage((e as Error).message);
    }
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <p className="text-sm text-ink-soft">Empty Gujarati boxes show the English text. Empty banner boxes show the standard wording.</p>

      <section className="card grid gap-4 sm:grid-cols-2">
        <h2 className="text-xl sm:col-span-2">Salon</h2>
        {text("salonNameEn", "Salon name (English)", 60)}
        {text("salonNameGu", "Salon name (Gujarati, optional)", 60, { lang: "gu" })}
        <div className="sm:col-span-2">
          <PhotoField label="Logo" value={form.logoUrl} onChange={(v) => set("logoUrl", v)} onBusy={setBusy} />
        </div>
      </section>

      <section className="card grid gap-4 sm:grid-cols-2">
        <h2 className="text-xl sm:col-span-2">Home banner</h2>
        {text("bannerTitleEn", "Heading (English)", 100)}
        {text("bannerTitleGu", "Heading (Gujarati, optional)", 100, { lang: "gu" })}
        {area("bannerTextEn", "Short text (English)", 300)}
        {area("bannerTextGu", "Short text (Gujarati, optional)", 300, "gu")}
        <div className="sm:col-span-2">
          <PhotoField label="Banner image" value={form.bannerImageUrl} onChange={(v) => set("bannerImageUrl", v)} onBusy={setBusy} />
        </div>
      </section>

      <section className="card grid gap-4 sm:grid-cols-2">
        <h2 className="text-xl sm:col-span-2">About and contact</h2>
        {area("aboutEn", "About the salon (English)", 3000)}
        {area("aboutGu", "About the salon (Gujarati, optional)", 3000, "gu")}
        {area("addressEn", "Address (English)", 300)}
        {area("addressGu", "Address (Gujarati, optional)", 300, "gu")}
        {text("phone", "Phone number", 20, { type: "tel" })}
        {text("instagramUrl", "Instagram link", 500, { type: "url" })}
        {text("facebookUrl", "Facebook link", 500, { type: "url" })}
        {text("youtubeUrl", "YouTube link", 500, { type: "url" })}
      </section>

      <section className="card space-y-4">
        <h2 className="text-xl">Gallery ({form.gallery.length} of {MAX_PHOTOS})</h2>
        <label className="block text-sm font-medium">
          Add photos (JPG, PNG or WebP, 5 MB each)
          <input
            type="file"
            multiple
            disabled={busy || form.gallery.length >= MAX_PHOTOS}
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => { void addPhotos([...(e.target.files ?? [])]); e.target.value = ""; }}
            className="mt-2 block max-w-full font-normal"
          />
        </label>
        <ul className="space-y-3">
          {form.gallery.map((image, index) => {
            const caption = (key: "captionEn" | "captionGu", value: string) =>
              setPhotos((list) => list.map((item, i) => (i === index ? { ...item, [key]: value } : item)));
            return (
              <li key={`${index}-${image.imageUrl}`} className="flex flex-wrap items-end gap-3 border-t border-line pt-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={image.imageUrl} alt={`Gallery photo ${index + 1}`} className="size-20 rounded-card border border-line object-cover" />
                <div className="grid min-w-52 flex-1 gap-3 sm:grid-cols-2">
                  <Field label="Caption (English, optional)" maxLength={120} value={image.captionEn ?? ""} onChange={(v) => caption("captionEn", v)} />
                  <Field label="Caption (Gujarati, optional)" lang="gu" maxLength={120} value={image.captionGu ?? ""} onChange={(v) => caption("captionGu", v)} />
                </div>
                <div className="flex gap-2">
                  <button type="button" disabled={index === 0} className="btn-secondary px-3" aria-label={`Move photo ${index + 1} up`} onClick={() => move(index, index - 1)}>↑</button>
                  <button type="button" disabled={index === form.gallery.length - 1} className="btn-secondary px-3" aria-label={`Move photo ${index + 1} down`} onClick={() => move(index, index + 1)}>↓</button>
                  <button type="button" className="btn-secondary px-3 text-danger" aria-label={`Remove photo ${index + 1}`} onClick={() => setPhotos((list) => list.filter((_, i) => i !== index))}>Remove</button>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="sticky bottom-0 space-y-2 border-t border-line bg-admin-bg py-3">
        {message && <Alert type={failed ? "danger" : busy ? "info" : "success"}>{message}</Alert>}
        <button type="submit" disabled={busy} className="btn-dark">Save website content</button>
      </div>
    </form>
  );
}

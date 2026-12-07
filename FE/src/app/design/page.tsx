"use client";

import { notFound } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Logo } from "@/components/Logo";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Dialog } from "@/components/ui/Dialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Field } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { SelectField } from "@/components/ui/SelectField";
import { SidePanel } from "@/components/ui/SidePanel";
import { Skeleton } from "@/components/ui/Skeleton";
import { TextAreaField } from "@/components/ui/TextAreaField";
import { AdminMock, BookingMock, HomeMock, ServicesMock } from "./MockupScreens";

const colours = [
  ["charcoal", "bg-charcoal"], ["ink-soft", "bg-ink-soft"], ["ivory", "bg-ivory"],
  ["surface", "bg-surface"], ["brass", "bg-brass"], ["brass-deep", "bg-brass-deep"],
  ["line", "bg-line"], ["line-strong", "bg-line-strong"], ["admin-bg", "bg-admin-bg"],
  ["barber", "bg-barber"], ["success", "bg-success"], ["success-soft", "bg-success-soft"],
  ["warning", "bg-warning"], ["warning-soft", "bg-warning-soft"], ["danger", "bg-danger"],
  ["danger-soft", "bg-danger-soft"], ["info", "bg-info"], ["info-soft", "bg-info-soft"],
] as const;

const sizes = [
  ["48", "text-5xl"], ["32", "text-title"], ["24", "text-2xl"], ["20", "text-xl"],
  ["18", "text-lg"], ["16", "text-base"], ["14", "text-sm"], ["12", "text-xs"],
] as const;

const spaces = [
  ["4", "w-1"], ["8", "w-2"], ["12", "w-3"], ["16", "w-4"],
  ["24", "w-6"], ["32", "w-8"], ["48", "w-12"], ["64", "w-16"],
] as const;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-4">
      <h2 className="border-b border-line pb-2 text-2xl">{title}</h2>
      {children}
    </section>
  );
}

export default function DesignPreviewPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <Preview />;
}

function Preview() {
  const [overlay, setOverlay] = useState<"dialog" | "panel" | null>(null);
  const [stylist, setStylist] = useState("any");
  const [text, setText] = useState("");
  const close = () => setOverlay(null);

  return (
    <div className="min-h-dvh">
      <header className="on-dark bg-charcoal text-ivory">
        <div className="container-page flex min-h-16 flex-wrap items-center justify-between gap-3">
          <Logo name="Design preview" />
          <p className="text-sm text-ivory/70">Not shown to customers</p>
        </div>
      </header>

      <main className="container-page space-y-12 py-8">
        <Alert type="info">This page is for approving the look. All names, prices and figures are samples, and grey or dark blocks stand in for photos.</Alert>

        <Section title="Home page">
          <HomeMock />
        </Section>

        <Section title="Services page">
          <ServicesMock />
        </Section>

        <Section title="Booking page (computer)">
          <p className="text-sm text-ink-soft md:hidden">On a phone, booking is shown one step at a time. See the next sample.</p>
          <div className="hidden md:block">
            <BookingMock />
          </div>
        </Section>

        <Section title="Booking step (phone)">
          <div className="mx-auto max-w-sm overflow-hidden rounded-card border border-line bg-ivory">
            <div className="flex items-center justify-between p-4 text-sm">
              <button type="button" className="btn-text"><Icon name="back" />Back</button>
              <p>Step 2 of 5</p>
            </div>
            <div role="progressbar" aria-label="Booking progress" aria-valuenow={2} aria-valuemin={0} aria-valuemax={5} className="h-1 bg-line">
              <div className="h-full w-2/5 bg-brass-deep" />
            </div>
            <div className="space-y-3 p-4">
              <h3 className="text-xl">Choose your stylist</h3>
              <label className="card choice p-4"><input type="radio" name="stylist" defaultChecked />Any available</label>
              <label className="card choice p-4"><input type="radio" name="stylist" />Sample stylist</label>
            </div>
            <div className="border-t border-line bg-surface p-4">
              <p className="mb-2 text-sm">2 services · ₹300</p>
              <button type="button" className="btn-primary w-full">Continue</button>
            </div>
          </div>
        </Section>

        <Section title="Admin panel">
          <p className="text-sm text-ink-soft">Dashboard and Services open here. In the real panel, a page is listed only when it is built.</p>
          <AdminMock onEdit={() => setOverlay("panel")} />
        </Section>

        <Section title="Colours">
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-6">
            {colours.map(([name, background]) => (
              <li key={name} className="text-xs">
                <div className={`h-14 rounded-control border border-line ${background}`} />
                <p className="mt-1">{name}</p>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Type">
          <ul className="space-y-2">
            {sizes.map(([px, size]) => (
              <li key={px} className={`${size} ${Number(px) >= 20 ? "font-serif" : ""}`}>{px} px · Look sharp</li>
            ))}
          </ul>
          <div lang="gu">
            <p className="font-serif text-title">સ્માર્ટ દેખાવ, શાનદાર અનુભવ.</p>
            <p>તમારી સેવા, તમારા સ્ટાઇલિસ્ટ અને તમારો સમય પસંદ કરો.</p>
          </div>
        </Section>

        <Section title="Space, corners and shadow">
          <ul className="space-y-1 text-xs">
            {spaces.map(([px, width]) => (
              <li key={px} className="flex items-center gap-3">
                <span className="w-8">{px}</span>
                <span className={`h-3 bg-brass ${width}`} />
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-4 text-sm">
            <div className="rounded-control border border-line bg-surface p-4">Control corner, 6 px</div>
            <div className="rounded-card bg-surface p-4 shadow-card">Card shadow, 10 px</div>
            <div className="rounded-card bg-surface p-4 shadow-overlay">Dialog shadow</div>
          </div>
        </Section>

        <Section title="Buttons">
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className="btn-primary">Book Appointment</button>
            <button type="button" className="btn-dark"><Icon name="plus" />Add service</button>
            <button type="button" className="btn-secondary">Cancel</button>
            <button type="button" className="btn-danger">Cancel booking</button>
            <button type="button" className="btn-text">Remove</button>
            <button type="button" className="btn-dark" disabled>Disabled</button>
            <button type="button" className="btn-dark" disabled aria-busy="true">Saving</button>
          </div>
        </Section>

        <Section title="Form fields">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" hint="As the customer should see it." value={text} onChange={setText} />
            <Field label="WhatsApp number" inputMode="tel" error="Enter a 10 digit number." defaultValue="98765" onChange={() => {}} />
            <SelectField label="Staff" defaultValue="any" onChange={() => {}}>
              <option value="any">Any available</option>
              <option value="a">Sample stylist</option>
            </SelectField>
            <TextAreaField label="Reason (optional)" onChange={() => {}} />
          </div>
          <fieldset>
            <legend className="text-sm font-medium">Checkbox, radio and switch</legend>
            <label className="choice"><input type="checkbox" defaultChecked />Haircut</label>
            <label className="choice"><input type="radio" name="sample" defaultChecked />Morning</label>
            <label className="choice"><input type="radio" name="sample" />Evening</label>
            <label className="choice"><input type="checkbox" role="switch" defaultChecked />Show on the website</label>
          </fieldset>
        </Section>

        <Section title="Cards">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="card">Plain card</div>
            {[["any", "Any available"], ["a", "Sample stylist"]].map(([id, name]) => (
              <button key={id} type="button" className="card-clickable" aria-pressed={stylist === id} onClick={() => setStylist(id!)}>
                {name}
                <span className="block text-sm text-ink-soft">{stylist === id ? "Selected" : "Tap to select"}</span>
              </button>
            ))}
          </div>
        </Section>

        <Section title="Status, empty and loading">
          <div className="flex flex-wrap gap-2">
            <Badge tone="success">Confirmed</Badge>
            <Badge tone="warning">No-show</Badge>
            <Badge tone="danger">Cancelled</Badge>
            <Badge tone="info">Upcoming</Badge>
            <Badge>Hidden</Badge>
          </div>
          <Alert type="success">Service saved.</Alert>
          <Alert type="warning">Hours are not saved yet. Check them and press Save.</Alert>
          <Alert type="danger" action={<button type="button" className="btn-secondary">Try again</button>}>
            Cannot reach the server.
          </Alert>
          <Alert type="info">Pay at the salon.</Alert>
          <EmptyState title="No services yet" text="Add your first service." action={<button type="button" className="btn-dark">Add service</button>} />
          <Skeleton rows={2} />
        </Section>

        <Section title="Dialog and side panel">
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn-secondary" onClick={() => setOverlay("dialog")}>Open dialog</button>
            <button type="button" className="btn-secondary" onClick={() => setOverlay("panel")}>Open side panel</button>
          </div>
        </Section>

      </main>

      <Dialog
        open={overlay === "dialog"}
        title="Cancel this booking?"
        onClose={close}
        actions={<>
          <button type="button" className="btn-secondary" onClick={close}>Keep booking</button>
          <button type="button" className="btn-danger" onClick={close}>Cancel booking</button>
        </>}
      >
        <p className="text-sm">Haircut with Sample stylist will be cancelled and the time becomes free.</p>
      </Dialog>

      <div className="ds-admin">
      <SidePanel
        open={overlay === "panel"}
        title="Edit service"
        onClose={close}
        actions={<>
          <button type="button" className="btn-secondary" onClick={close}>Cancel</button>
          <button type="button" className="btn-dark" onClick={close}>Save service</button>
        </>}
      >
        <div className="space-y-4">
          <Field label="Name (English)" defaultValue="Haircut" onChange={() => {}} />
          <Field label="Price (₹)" type="number" defaultValue="200" onChange={() => {}} />
          <Field label="Duration (minutes)" type="number" defaultValue="30" onChange={() => {}} />
        </div>
      </SidePanel>
      </div>
    </div>
  );
}

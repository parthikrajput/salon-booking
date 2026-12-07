"use client";

import { useState, type ReactNode } from "react";
import { Logo } from "@/components/Logo";
import { Badge } from "@/components/ui/Badge";
import { Field } from "@/components/ui/Field";
import { Icon, type IconName } from "@/components/ui/Icon";
import { SelectField } from "@/components/ui/SelectField";
import { dictionaries } from "@/lib/i18n";

// Screen layouts from the reference mockup, filled with sample data.
const t = dictionaries.en;

const services = [
  { name: "Haircut", price: "₹200", time: "30 min", shown: true },
  { name: "Hair colour", price: "₹900", time: "90 min", shown: true },
  { name: "Hair spa", price: "₹700", time: "60 min", shown: true },
  { name: "Beard trim", price: "₹100", time: "15 min", shown: false },
];

// Stands in until the owner gives real photos.
function Photo({ className = "", dark = false }: { className?: string; dark?: boolean }) {
  const tone = dark ? "from-charcoal via-charcoal to-brass-deep text-ivory/70" : "from-line to-ivory text-ink-soft";
  return (
    <div className={`flex items-center justify-end bg-linear-to-br p-4 text-xs ${tone} ${className}`}>
      <span className="flex items-center gap-1"><Icon name="image" className="size-4" />Photo</span>
    </div>
  );
}

export function Frame({ children }: { children: ReactNode }) {
  return <div className="overflow-hidden rounded-card border border-line bg-ivory shadow-card">{children}</div>;
}

export function SiteHeaderMock() {
  const [open, setOpen] = useState(false);
  const links = ["Home", "Services", "About", "Offers", "Gallery", "Contact"];
  const items = links.map((label, i) => (
    <li key={label}>
      <a
        href="#top"
        aria-current={i === 0 ? "page" : undefined}
        className="flex min-h-11 min-w-11 items-center text-sm text-ivory/85 hover:text-brass aria-[current=page]:text-brass"
      >
        {label}
      </a>
    </li>
  ));

  return (
    <header className="on-dark bg-charcoal px-4 text-ivory">
      <div className="flex min-h-16 items-center justify-between gap-3">
        <Logo name={t.salonName} />
        <nav aria-label="Sample website" className="hidden lg:block">
          <ul className="flex gap-5">{items}</ul>
        </nav>
        <div className="flex items-center gap-1">
          <button type="button" lang="gu" aria-label="ગુજરાતી" className="min-h-11 min-w-11 text-sm">ગુ</button>
          <button type="button" className="btn-primary hidden lg:inline-flex">Book Now</button>
          <button
            type="button"
            aria-expanded={open}
            aria-label={open ? t.close : t.menu}
            onClick={() => setOpen(!open)}
            className="flex min-h-11 min-w-11 items-center justify-center lg:hidden"
          >
            <Icon name={open ? "close" : "menu"} />
          </button>
        </div>
      </div>
      {open && (
        <nav aria-label="Sample website menu" className="pb-4 lg:hidden">
          <ul>{items}</ul>
          <button type="button" className="btn-primary w-full">Book Now</button>
        </nav>
      )}
    </header>
  );
}

export function HomeMock() {
  const icons: IconName[] = ["users", "clock", "phone"];
  return (
    <Frame>
      <SiteHeaderMock />
      <div className="relative">
        <Photo dark className="absolute inset-0 items-end" />
        <div className="relative max-w-md space-y-4 px-6 py-16 text-ivory">
          <h3 className="text-title sm:text-5xl">{t.hero.title}</h3>
          <p className="text-ivory/85">{t.hero.text}</p>
          <button type="button" className="btn-primary">{t.book}</button>
        </div>
      </div>
      <ul className="grid gap-6 border-b border-line bg-surface p-6 sm:grid-cols-3">
        {t.highlights.map((item, i) => (
          <li key={item.title} className="flex gap-3">
            <Icon name={icons[i]!} className="size-6 text-brass-deep" />
            <div>
              <p className="font-semibold">{item.title}</p>
              <p className="text-sm text-ink-soft">{item.text}</p>
            </div>
          </li>
        ))}
      </ul>
      <div className="space-y-4 p-6">
        <h3 className="text-center text-2xl">Our services</h3>
        <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {services.map((s) => (
            <li key={s.name} className="overflow-hidden rounded-card border border-line bg-surface shadow-card">
              <Photo className="h-28" />
              <div className="p-3">
                <p className="font-serif text-lg">{s.name}</p>
                <p className="text-sm text-ink-soft">{s.price}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </Frame>
  );
}

function Banner({ title, text }: { title: string; text: string }) {
  return (
    <div className="relative">
      <Photo dark className="absolute inset-0" />
      <div className="relative px-6 py-10 text-ivory">
        <h3 className="text-title">{title}</h3>
        <p className="text-sm text-ivory/85">{text}</p>
      </div>
    </div>
  );
}

export function ServicesMock() {
  return (
    <Frame>
      <SiteHeaderMock />
      <Banner title="Our services" text="Prices and time for each service." />
      <div className="space-y-6 p-6">
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((s) => (
            <li key={s.name} className="overflow-hidden rounded-card border border-line bg-surface shadow-card">
              <Photo className="h-36" />
              <div className="flex items-end justify-between gap-3 p-4">
                <div>
                  <p className="font-serif text-lg">{s.name}</p>
                  <p className="text-sm text-ink-soft">{s.price} · {s.time}</p>
                </div>
                <button type="button" className="btn-secondary px-4" aria-label={`Book ${s.name}`}>Book</button>
              </div>
            </li>
          ))}
        </ul>
        <div className="relative overflow-hidden rounded-card">
          <Photo dark className="absolute inset-0" />
          <div className="relative p-6 text-ivory">
            <p className="font-serif text-2xl text-brass">Special offer</p>
            <p className="text-sm">Sample offer text. Real offers come from the admin panel.</p>
          </div>
        </div>
      </div>
    </Frame>
  );
}

const times = ["09:00", "10:00", "11:00", "14:00", "15:00", "16:00"];

// Computer layout. On a phone the same parts are shown one step at a time.
export function BookingMock() {
  const [day, setDay] = useState(8);
  const [time, setTime] = useState("10:00");
  const pressed = "aria-pressed:bg-charcoal aria-pressed:text-ivory";

  return (
    <Frame>
      <SiteHeaderMock />
      <Banner title="Book appointment" text="Choose your service and time." />
      <div className="grid gap-6 p-6 lg:grid-cols-2">
        <div className="space-y-4">
          <fieldset className="space-y-2">
            <legend className="mb-2 font-serif text-xl">Select service</legend>
            {services.slice(0, 3).map((s, i) => (
              <label key={s.name} className="card choice px-4 py-2">
                <input type="checkbox" defaultChecked={i === 0} />
                <span className="flex-1">{s.name}</span>
                <span className="text-sm text-ink-soft">{s.price} · {s.time}</span>
              </label>
            ))}
          </fieldset>
          <SelectField label="Stylist" defaultValue="any" onChange={() => {}}>
            <option value="any">{t.booking.any}</option>
            <option value="a">Sample stylist</option>
          </SelectField>
          <Field label={t.booking.name} autoComplete="off" onChange={() => {}} />
          <Field label={t.booking.phone} inputMode="tel" autoComplete="off" onChange={() => {}} />
        </div>
        <div className="space-y-4">
          <p className="font-serif text-xl">Select date and time</p>
          <div className="card p-3">
            <p className="mb-2 text-center font-semibold">December 2026</p>
            <div className="grid grid-cols-7 text-center text-sm">
              {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => (
                <span key={d} className="py-1 text-ink-soft">{d}</span>
              ))}
              {/* 1 December 2026 is a Tuesday. */}
              <span />
              <span />
              {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                <button
                  key={d}
                  type="button"
                  disabled={d < 7}
                  aria-pressed={day === d}
                  aria-label={`${d} December`}
                  onClick={() => setDay(d)}
                  className={`min-h-11 rounded-full disabled:text-ink-soft/50 ${pressed}`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {times.map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={time === value}
                onClick={() => setTime(value)}
                className={`min-h-11 rounded-control border border-line-strong text-sm ${pressed}`}
              >
                {value}
              </button>
            ))}
          </div>
          <p className="text-sm">{day} December, {time} · ₹200 · Pay at the salon</p>
          <button type="button" className="btn-primary w-full">{t.booking.confirm}</button>
        </div>
      </div>
    </Frame>
  );
}

const adminNav: { group: string; items: [string, IconName][] }[] = [
  { group: "Daily", items: [["Dashboard", "dashboard"], ["Bookings", "calendar"]] },
  { group: "Salon", items: [["Services", "scissors"], ["Staff", "users"], ["Timings", "clock"]] },
  { group: "Website", items: [["Offers", "tag"], ["Content", "image"]] },
  { group: "Safety", items: [["Blocked numbers", "ban"]] },
];

const today = [
  { time: "10:00", customer: "Sample customer 1", service: "Haircut", tone: "success", status: "Completed" },
  { time: "11:30", customer: "Sample customer 2", service: "Hair spa", tone: "info", status: "Upcoming" },
  { time: "14:00", customer: "Sample customer 3", service: "Hair colour", tone: "danger", status: "Cancelled" },
] as const;

function Dashboard() {
  return (
    <div className="space-y-4">
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[["Today", "8"], ["Upcoming", "24"], ["Completed", "5"], ["Failed messages", "0"]].map(([label, count]) => (
          <li key={label} className="card p-4">
            <p className="text-sm text-ink-soft">{label}</p>
            <p className="text-title font-semibold">{count}</p>
          </li>
        ))}
      </ul>
      <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
        <div className="card p-4">
          <h4 className="mb-2 font-semibold">Today&apos;s bookings</h4>
          <ul>
            {today.map((b) => (
              <li key={b.time} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line py-3 text-sm">
                <span className="w-12 font-semibold">{b.time}</span>
                <span className="min-w-0 flex-1 basis-40">{b.customer} · {b.service}</span>
                <Badge tone={b.tone}>{b.status}</Badge>
              </li>
            ))}
          </ul>
        </div>
        <div className="card p-4">
          <h4 className="mb-2 font-semibold">Upcoming</h4>
          <ul>
            {["Tomorrow, 10:00", "Tomorrow, 12:30", "9 December, 16:00"].map((when, i) => (
              <li key={when} className="border-t border-line py-3 text-sm">
                <p className="font-semibold">{when}</p>
                <p className="text-ink-soft">Sample customer {i + 4}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function ServiceList({ onEdit }: { onEdit: () => void }) {
  const status = (shown: boolean) => <Badge tone={shown ? "success" : "neutral"}>{shown ? "Shown" : "Hidden"}</Badge>;
  const edit = (name: string) => (
    <button type="button" className="btn-secondary px-4" aria-label={`Edit ${name}`} onClick={onEdit}>Edit</button>
  );
  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <button type="button" className="btn-dark" onClick={onEdit}><Icon name="plus" />Add service</button>
      </div>
      <ul className="space-y-3 xl:hidden">
        {services.map((s) => (
          <li key={s.name} className="card flex items-center justify-between gap-3 p-4">
            <div>
              <p className="font-medium">{s.name} {status(s.shown)}</p>
              <p className="text-sm text-ink-soft">{s.price} · {s.time}</p>
            </div>
            {edit(s.name)}
          </li>
        ))}
      </ul>
      <div className="card hidden p-0 xl:block">
        <table className="w-full text-left text-sm">
          <thead className="text-ink-soft">
            <tr>{["Name", "Price", "Time", "Status", "Action"].map((h) => <th key={h} scope="col" className="p-3 font-medium">{h}</th>)}</tr>
          </thead>
          <tbody>
            {services.map((s) => (
              <tr key={s.name} className="border-t border-line">
                <td className="p-3 font-medium">{s.name}</td>
                <td className="p-3">{s.price}</td>
                <td className="p-3">{s.time}</td>
                <td className="p-3">{status(s.shown)}</td>
                <td className="p-3">{edit(s.name)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminMock({ onEdit }: { onEdit: () => void }) {
  const [view, setView] = useState("Dashboard");
  const [open, setOpen] = useState(false);

  return (
    <Frame>
      <div className="ds-admin lg:flex">
        <aside className={`on-dark w-full shrink-0 bg-charcoal p-3 text-ivory lg:block lg:w-56 ${open ? "block" : "hidden"}`}>
          <div className="px-2 py-2"><Logo name={t.salonName} /></div>
          <nav aria-label="Sample admin menu">
            {adminNav.map(({ group, items }) => (
              <div key={group} className="mt-3">
                <p className="px-3 text-xs text-ivory/60">{group}</p>
                <ul>
                  {items.map(([label, icon]) => (
                    <li key={label}>
                      <button
                        type="button"
                        aria-current={view === label ? "page" : undefined}
                        onClick={() => {
                          // Only these two screens are part of the preview.
                          if (label === "Dashboard" || label === "Services") {
                            setView(label);
                            setOpen(false);
                          }
                        }}
                        className="flex min-h-11 w-full items-center gap-3 rounded-control px-3 text-left text-sm hover:bg-ivory/10 aria-[current=page]:bg-brass aria-[current=page]:font-semibold aria-[current=page]:text-charcoal"
                      >
                        <Icon name={icon} />{label}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </aside>
        <div className="min-w-0 flex-1">
          <div className="flex min-h-16 items-center gap-2 border-b border-line bg-white px-4">
            <button
              type="button"
              aria-expanded={open}
              aria-label="Admin menu"
              onClick={() => setOpen(!open)}
              className="-ml-2 flex min-h-11 min-w-11 items-center justify-center lg:hidden"
            >
              <Icon name={open ? "close" : "menu"} />
            </button>
            <h3 className="flex-1 text-xl">{view}</h3>
            <button type="button" className="btn-secondary shrink-0 whitespace-nowrap px-3"><Icon name="logout" />Log out</button>
          </div>
          <div className="p-4">{view === "Dashboard" ? <Dashboard /> : <ServiceList onEdit={onEdit} />}</div>
        </div>
      </div>
    </Frame>
  );
}

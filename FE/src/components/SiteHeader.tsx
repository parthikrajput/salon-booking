"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import type { Dictionary, Lang } from "@/lib/i18n";
import { LanguageSwitch } from "./LanguageSwitch";
import { Logo } from "./Logo";
import { Icon } from "./ui/Icon";

export function SiteHeader({ lang, t, name, logoUrl }: {
  lang: Lang;
  t: Dictionary;
  name: string;
  logoUrl: string | null;
}) {
  const pathname = usePathname();
  // Remembering the page the menu was opened on closes it after navigation.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;

  const links = [
    { href: "/", label: t.nav.home },
    { href: "/services", label: t.nav.services },
    { href: "/about", label: t.nav.about },
    { href: "/offers", label: t.nav.offers },
    { href: "/gallery", label: t.nav.gallery },
    { href: "/contact", label: t.nav.contact },
  ];

  const items = links.map((link) => (
    <li key={link.href}>
      <Link
        href={link.href}
        onClick={() => setOpenOn(null)}
        aria-current={pathname === link.href ? "page" : undefined}
        className="flex min-h-11 min-w-11 items-center text-sm text-ivory/85 hover:text-brass aria-[current=page]:text-brass"
      >
        {link.label}
      </Link>
    </li>
  ));

  return (
    <header className="on-dark bg-charcoal text-ivory">
      <div className="container-page flex min-h-16 items-center justify-between gap-3">
        <Link href="/" className="flex min-h-11 min-w-0 items-center">
          <Logo name={name} logoUrl={logoUrl} />
        </Link>
        <nav className="hidden lg:block">
          <ul className="flex gap-4 xl:gap-6">{items}</ul>
        </nav>
        <div className="flex shrink-0 items-center gap-2">
          <LanguageSwitch lang={lang} label={t.switchLabel} />
          <Link href="/book" className="btn-primary hidden px-4 lg:inline-flex">{t.bookNow}</Link>
          <button
            type="button"
            onClick={() => setOpenOn(open ? null : pathname)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? t.close : t.menu}
            className="flex min-h-11 min-w-11 items-center justify-center lg:hidden"
          >
            <Icon name={open ? "close" : "menu"} />
          </button>
        </div>
      </div>
      <nav id="mobile-menu" hidden={!open} className="container-page pb-4 lg:hidden">
        <ul>{items}</ul>
        <Link href="/book" onClick={() => setOpenOn(null)} className="btn-primary mt-2 w-full">{t.book}</Link>
      </nav>
    </header>
  );
}

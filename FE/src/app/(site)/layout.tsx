import type { Metadata } from "next";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { ownText } from "@/lib/format";
import { getDictionary } from "@/lib/lang";
import { getSite } from "@/lib/site";

// The owner's salon name, or the placeholder while the backend is unreachable or unset.
async function brand() {
  const { lang, t } = await getDictionary();
  const content = (await getSite())?.content;
  return {
    lang,
    t,
    name: ownText(lang, content?.salonNameEn, content?.salonNameGu, t.salonName),
    logoUrl: content?.logoUrl ?? null,
  };
}

export async function generateMetadata(): Promise<Metadata> {
  const { name, t } = await brand();
  return { title: name, description: t.hero.text };
}

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const { lang, t, name, logoUrl } = await brand();
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader lang={lang} t={t} name={name} logoUrl={logoUrl} />
      <main className="flex-1">{children}</main>
      <SiteFooter name={name} logoUrl={logoUrl} />
    </div>
  );
}

import Link from "next/link";
import { Banner } from "@/components/Banner";
import { OfferList } from "@/components/OfferList";
import { OpeningHours } from "@/components/OpeningHours";
import { ServiceCard } from "@/components/ServiceCard";
import { Icon, type IconName } from "@/components/ui/Icon";
import { ownText } from "@/lib/format";
import { getDictionary } from "@/lib/lang";
import { getSite } from "@/lib/site";

const highlightIcons: IconName[] = ["users", "clock", "phone"];

export default async function HomePage() {
  const { lang, t } = await getDictionary();
  const site = await getSite();
  const content = site?.content;
  return (
    <>
      <Banner
        large
        eyebrow={t.hero.eyebrow}
        title={ownText(lang, content?.bannerTitleEn, content?.bannerTitleGu, t.hero.title)}
        text={ownText(lang, content?.bannerTextEn, content?.bannerTextGu, t.hero.text)}
        image={content?.bannerImageUrl}
      >
        <Link href="/book" className="btn-primary mt-8">{t.book}</Link>
      </Banner>
      <div className="border-b border-line bg-surface">
        <ul className="container-page grid gap-6 py-8 md:grid-cols-3">
          {t.highlights.map((item, i) => (
            <li key={item.title} className="flex gap-3">
              <Icon name={highlightIcons[i]!} className="size-6 text-brass-deep" />
              <div>
                <h2 className="text-lg">{item.title}</h2>
                <p className="mt-1 text-sm text-ink-soft">{item.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
      {site && site.services.length > 0 && (
        <section className="container-page pt-12">
          <h2 className="mb-6 text-center text-title">{t.ourServices}</h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {site.services.slice(0, 4).map((s) => <ServiceCard key={s.id} lang={lang} t={t} service={s} />)}
          </ul>
          <p className="mt-4 text-center">
            <Link href="/services" className="btn-text">{t.allServices}</Link>
          </p>
        </section>
      )}
      {site && site.offers.length > 0 && (
        <section className="container-page pt-12">
          <h2 className="mb-6 text-center text-title">{t.nav.offers}</h2>
          <OfferList lang={lang} t={t} offers={site.offers.slice(0, 3)} />
          {site.offers.length > 3 && (
            <p className="mt-4 text-center">
              <Link href="/offers" className="btn-text">{t.allOffers}</Link>
            </p>
          )}
        </section>
      )}
      {site && site.hours.length > 0 && (
        <div className="container-page pt-12">
          <OpeningHours lang={lang} t={t} hours={site.hours} holidays={site.holidays} />
        </div>
      )}
      <div className="pb-12" />
    </>
  );
}

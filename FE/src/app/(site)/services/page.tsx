import Link from "next/link";
import { Banner } from "@/components/Banner";
import { Photo } from "@/components/Photo";
import { ServiceCard } from "@/components/ServiceCard";
import { groupByCategory, pick } from "@/lib/format";
import { getDictionary } from "@/lib/lang";
import { getSite } from "@/lib/site";

export default async function ServicesPage() {
  const { lang, t } = await getDictionary();
  const site = await getSite();
  const offer = site?.offers[0];

  return (
    <>
      <Banner title={t.nav.services} image={site?.content.bannerImageUrl} />
      <div className="container-page py-10">
        {!site && <p role="alert" className="text-center text-ink-soft">{t.unavailable}</p>}
        {site && site.services.length === 0 && <p className="text-center text-ink-soft">{t.noServices}</p>}
        {site && groupByCategory(site.services).map(([category, services]) => (
          <section key={category} className="mb-10">
            <h2 className="text-2xl">{pick(lang, category, services[0]!.categoryGu)}</h2>
            <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {services.map((s) => <ServiceCard key={s.id} lang={lang} t={t} service={s} book />)}
            </ul>
          </section>
        ))}
        {offer && (
          <div className="on-dark relative isolate mb-10 overflow-hidden rounded-card text-ivory">
            <Photo src={offer.imageUrl} dark className="absolute inset-0 -z-20 size-full" />
            {offer.imageUrl && <div className="absolute inset-0 -z-10 bg-charcoal/75" />}
            <div className="p-6">
              <p className="font-serif text-2xl text-brass">{pick(lang, offer.titleEn, offer.titleGu)}</p>
              <Link href="/offers" className="mt-2 inline-flex min-h-11 items-center underline">{t.allOffers}</Link>
            </div>
          </div>
        )}
        <div className="text-center">
          <Link href="/book" className="btn-primary">{t.book}</Link>
        </div>
      </div>
    </>
  );
}

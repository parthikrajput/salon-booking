import Link from "next/link";
import { Banner } from "@/components/Banner";
import { OfferList } from "@/components/OfferList";
import { getDictionary } from "@/lib/lang";
import { getSite } from "@/lib/site";

export default async function OffersPage() {
  const { lang, t } = await getDictionary();
  const site = await getSite();

  return (
    <>
      <Banner title={t.nav.offers} image={site?.content.bannerImageUrl} />
      <div className="container-page py-10">
        {!site && <p role="alert" className="text-center text-ink-soft">{t.unavailable}</p>}
        {site && site.offers.length === 0 && <p className="text-center text-ink-soft">{t.noOffers}</p>}
        {site && <OfferList lang={lang} t={t} offers={site.offers} featured />}
        <div className="mt-10 text-center">
          <Link href="/book" className="btn-primary">{t.book}</Link>
        </div>
      </div>
    </>
  );
}

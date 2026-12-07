import { Banner } from "@/components/Banner";
import { BookingFlow } from "@/components/BookingFlow";
import { getDictionary } from "@/lib/lang";
import { getSite } from "@/lib/site";

export default async function BookPage() {
  const { lang, t } = await getDictionary();
  const site = await getSite();

  return (
    <>
    <Banner title={t.book} text={t.hero.text} image={site?.content.bannerImageUrl} />
    <div className="container-page py-8">
      {!site && <p role="alert" className="text-center text-ink-soft">{t.unavailable}</p>}
      {site && site.services.length === 0 && <p className="text-center text-ink-soft">{t.noServices}</p>}
      {site && site.services.length > 0 && (
        <BookingFlow lang={lang} t={t} services={site.services} staff={site.staff} />
      )}
    </div>
    </>
  );
}

import { Banner } from "@/components/Banner";
import { OpeningHours } from "@/components/OpeningHours";
import { ownText } from "@/lib/format";
import { getDictionary } from "@/lib/lang";
import { getSite } from "@/lib/site";

export default async function ContactPage() {
  const { lang, t } = await getDictionary();
  const site = await getSite();
  const content = site?.content;
  const address = ownText(lang, content?.addressEn, content?.addressGu);
  const social = [
    ["Instagram", content?.instagramUrl],
    ["Facebook", content?.facebookUrl],
    ["YouTube", content?.youtubeUrl],
  ].filter((item): item is [string, string] => Boolean(item[1]));
  const hasDetails = Boolean(address || content?.phone || social.length > 0);
  const link = "inline-flex min-h-11 items-center underline";

  return (
    <>
      <Banner title={t.nav.contact} image={content?.bannerImageUrl} />
      <div className="container-page grid items-start gap-6 py-10 md:grid-cols-2">
        {!site && <p role="alert" className="text-ink-soft">{t.unavailable}</p>}
        {site && !address && !content?.phone && <p className="text-ink-soft">{t.moreContact}</p>}
        {hasDetails && (
          <section className="card mx-auto w-full max-w-md space-y-5">
            {content?.phone && (
              <div>
                <h2 className="text-lg">{t.call}</h2>
                <a href={`tel:${content.phone.replace(/[^+\d]/g, "")}`} className={link}>{content.phone}</a>
              </div>
            )}
            {address && (
              <div>
                <h2 className="text-lg">{t.address}</h2>
                <p className="mt-1 text-sm whitespace-pre-line text-ink-soft">{address}</p>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(content?.addressEn || address)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={link}
                >
                  {t.viewMap}
                </a>
              </div>
            )}
            {social.length > 0 && (
              <div>
                <h2 className="text-lg">{t.follow}</h2>
                <ul className="flex flex-wrap gap-5">
                  {social.map(([name, url]) => (
                    <li key={name}>
                      <a href={url} target="_blank" rel="noopener noreferrer" className={link}>{name}</a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        )}
        {site && <OpeningHours lang={lang} t={t} hours={site.hours} holidays={site.holidays} />}
      </div>
    </>
  );
}

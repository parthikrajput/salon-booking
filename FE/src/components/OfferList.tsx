import { formatDate, ownText, pick } from "@/lib/format";
import type { Dictionary, Lang } from "@/lib/i18n";
import type { Site } from "@/lib/types";
import { Photo } from "./Photo";

// With featured, the first offer is shown large above the others.
export function OfferList({ lang, t, offers, featured = false }: {
  lang: Lang;
  t: Dictionary;
  offers: Site["offers"];
  featured?: boolean;
}) {
  return (
    <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {offers.map((offer, index) => {
        const description = ownText(lang, offer.descriptionEn, offer.descriptionGu);
        const large = featured && index === 0;
        return (
          <li key={offer.id} className={`card overflow-hidden p-0 ${large ? "md:col-span-2 md:flex lg:col-span-3" : ""}`}>
            {(offer.imageUrl || large) && (
              <Photo src={offer.imageUrl} className={large ? "aspect-video w-full md:w-1/2" : "aspect-video w-full"} />
            )}
            <div className={large ? "flex flex-col justify-center p-6" : "p-5"}>
              <h3 className={large ? "text-title" : "text-xl"}>{pick(lang, offer.titleEn, offer.titleGu)}</h3>
              {description && <p className="mt-2 text-sm whitespace-pre-line text-ink-soft">{description}</p>}
              <p className="mt-3 text-sm text-brass-deep">{t.validUntil} {formatDate(lang, offer.endsOn)}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

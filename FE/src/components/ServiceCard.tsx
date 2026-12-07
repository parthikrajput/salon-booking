import Link from "next/link";
import { formatPrice, pick } from "@/lib/format";
import type { Dictionary, Lang } from "@/lib/i18n";
import type { Site } from "@/lib/types";
import { Photo } from "./Photo";

export function ServiceCard({ lang, t, service, book = false }: {
  lang: Lang;
  t: Dictionary;
  service: Site["services"][number];
  book?: boolean;
}) {
  const name = pick(lang, service.nameEn, service.nameGu);
  return (
    <li className="card flex flex-col overflow-hidden p-0">
      <Photo src={service.photoUrl} className="h-32 w-full sm:h-40" />
      <div className="flex flex-1 flex-wrap items-end justify-between gap-3 p-4">
        <div className="min-w-0">
          <h3 className="text-lg">{name}</h3>
          <p className="text-sm text-ink-soft">
            <span className="font-semibold text-brass-deep">{formatPrice(lang, service.priceInr)}</span>
            {" · "}{service.durationMin} {t.minutes}
          </p>
        </div>
        {book && (
          <Link href="/book" className="btn-secondary px-4" aria-label={`${t.bookShort}: ${name}`}>{t.bookShort}</Link>
        )}
      </div>
    </li>
  );
}

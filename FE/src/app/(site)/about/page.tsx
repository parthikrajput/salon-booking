import Link from "next/link";
import { Banner } from "@/components/Banner";
import { Photo } from "@/components/Photo";
import { Icon } from "@/components/ui/Icon";
import { ownText } from "@/lib/format";
import { getDictionary } from "@/lib/lang";
import { getSite } from "@/lib/site";

export default async function AboutPage() {
  const { lang, t } = await getDictionary();
  const site = await getSite();
  const content = site?.content;
  const about = ownText(lang, content?.aboutEn, content?.aboutGu);

  return (
    <>
      <Banner title={t.about} image={content?.bannerImageUrl} />
      <div className="container-page grid gap-8 py-10 md:grid-cols-2">
        <div>
          {!site && <p role="alert" className="text-ink-soft">{t.unavailable}</p>}
          {about && <p className="mb-6 whitespace-pre-line text-ink-soft">{about}</p>}
          <ul className="space-y-4">
            {t.highlights.map((item) => (
              <li key={item.title} className="flex gap-3">
                <Icon name="check" className="size-6 text-brass-deep" />
                <div>
                  <h2 className="text-lg">{item.title}</h2>
                  <p className="text-sm text-ink-soft">{item.text}</p>
                </div>
              </li>
            ))}
          </ul>
          <Link href="/book" className="btn-primary mt-8">{t.book}</Link>
        </div>
        <Photo src={site?.gallery[0]?.imageUrl} className="min-h-64 w-full rounded-card md:h-full" />
      </div>
    </>
  );
}

import { Banner } from "@/components/Banner";
import { ownText } from "@/lib/format";
import { getDictionary } from "@/lib/lang";
import { getSite } from "@/lib/site";

export default async function GalleryPage() {
  const { lang, t } = await getDictionary();
  const site = await getSite();

  return (
    <>
    <Banner title={t.nav.gallery} image={site?.content.bannerImageUrl} />
    <div className="container-page py-10">
      {!site && <p role="alert" className="text-center text-ink-soft">{t.unavailable}</p>}
      {site && site.gallery.length === 0 && <p className="text-center text-ink-soft">{t.noGallery}</p>}
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {site?.gallery.map((image, index) => {
          const caption = ownText(lang, image.captionEn, image.captionGu);
          return (
            <li key={`${index}-${image.imageUrl}`}>
              <figure>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={image.imageUrl}
                  alt={caption ? "" : `${t.galleryPhoto} ${index + 1}`}
                  loading="lazy"
                  className="aspect-square w-full rounded-card border border-line object-cover"
                />
                {caption && <figcaption className="mt-1 text-center text-sm text-ink-soft">{caption}</figcaption>}
              </figure>
            </li>
          );
        })}
      </ul>
    </div>
    </>
  );
}

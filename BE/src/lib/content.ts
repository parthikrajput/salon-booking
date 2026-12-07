// Offers, website text and the photo gallery.
import { and, asc, desc, eq, gte, inArray, lte } from "drizzle-orm";
import { galleryImages, offers, siteContent } from "../db/schema.js";
import type { Database } from "../db/types.js";
import { HttpError } from "./errors.js";
import type { ContentInput, OfferInput } from "./validation.js";

export function listOffers(db: Database) {
  return db.select().from(offers).orderBy(desc(offers.startsOn), asc(offers.titleEn));
}

// What the website shows today: switched on, started and not yet over.
export function currentOffers(db: Database, today: string) {
  return db.select({
    id: offers.id,
    titleEn: offers.titleEn,
    titleGu: offers.titleGu,
    descriptionEn: offers.descriptionEn,
    descriptionGu: offers.descriptionGu,
    imageUrl: offers.imageUrl,
    endsOn: offers.endsOn,
  }).from(offers)
    .where(and(eq(offers.active, true), lte(offers.startsOn, today), gte(offers.endsOn, today)))
    .orderBy(asc(offers.endsOn), asc(offers.titleEn));
}

export async function createOffer(db: Database, input: OfferInput) {
  const [row] = await db.insert(offers).values(input).returning();
  return row!;
}

export async function updateOffer(db: Database, id: string, input: OfferInput) {
  const [row] = await db.update(offers).set(input).where(eq(offers.id, id)).returning();
  if (!row) throw new HttpError(404, "Offer not found");
  return row;
}

// site_content keys. Translated entries become two fields, e.g. aboutEn and aboutGu.
const TRANSLATED = {
  salonName: "salon_name",
  bannerTitle: "banner_title",
  bannerText: "banner_text",
  about: "about",
  address: "address",
} as const;
const PLAIN = {
  logoUrl: "logo_url",
  bannerImageUrl: "banner_image",
  phone: "phone",
  instagramUrl: "instagram",
  facebookUrl: "facebook",
  youtubeUrl: "youtube",
} as const;
const KEYS = [...Object.values(TRANSLATED), ...Object.values(PLAIN)];

type Fields = Omit<ContentInput, "gallery">;

export async function getContent(db: Database): Promise<Fields> {
  const rows = await db.select().from(siteContent).where(inArray(siteContent.key, KEYS));
  const row = (key: string) => rows.find((r) => r.key === key);
  return Object.fromEntries([
    ...Object.entries(TRANSLATED).flatMap(([field, key]) => [
      [`${field}En`, row(key)?.valueEn || null],
      [`${field}Gu`, row(key)?.valueGu || null],
    ]),
    ...Object.entries(PLAIN).map(([field, key]) => [field, row(key)?.valueEn || null]),
  ]) as Fields;
}

export function listGallery(db: Database) {
  return db.select({
    imageUrl: galleryImages.imageUrl,
    captionEn: galleryImages.captionEn,
    captionGu: galleryImages.captionGu,
  }).from(galleryImages).orderBy(asc(galleryImages.sortOrder));
}

// The admin screen sends everything, so what is missing was removed.
export async function saveContent(db: Database, input: ContentInput) {
  const values = input as unknown as Record<string, string | null>;
  const rows = [
    ...Object.entries(TRANSLATED).map(([field, key]) => ({
      key, valueEn: values[`${field}En`] ?? "", valueGu: values[`${field}Gu`] ?? null,
    })),
    ...Object.entries(PLAIN).map(([field, key]) => ({ key, valueEn: values[field] ?? "", valueGu: null })),
  ].filter((r) => r.valueEn || r.valueGu);

  await db.transaction(async (tx) => {
    await tx.delete(siteContent).where(inArray(siteContent.key, KEYS));
    if (rows.length > 0) await tx.insert(siteContent).values(rows);
    await tx.delete(galleryImages);
    if (input.gallery.length > 0) {
      await tx.insert(galleryImages).values(input.gallery.map((image, sortOrder) => ({ ...image, sortOrder })));
    }
  });
}

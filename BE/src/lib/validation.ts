import { z } from "zod";
import { HttpError } from "./errors.js";
import { normalizePhone } from "./phone.js";

const required = (label: string, max = 80) =>
  z.string({ error: `${label} is required` }).trim()
    .min(1, `${label} is required`)
    .max(max, `${label} is too long`);

// Empty Gujarati text is stored as null so the website falls back to English.
const optional = (max = 80) =>
  z.string().trim().max(max, "Text is too long").nullish().transform((v) => v || null);

const photoUrl = z.url({ protocol: /^https?$/, error: "Photo address is not valid" })
  .max(500).nullish().transform((v) => v ?? null);

const whole = (label: string, min: number, max: number) =>
  z.number({ error: `${label} must be a number` })
    .int(`${label} must be a whole number`)
    .min(min, `${label} must be at least ${min}`)
    .max(max, `${label} must be at most ${max}`);

const isoDate = z.iso.date("Enter a valid date");
const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Enter a valid time");
const unique = (values: unknown[]) => new Set(values).size === values.length;

export const serviceInput = z.object({
  nameEn: required("Name"),
  nameGu: optional(),
  categoryEn: required("Category", 40),
  categoryGu: optional(40),
  priceInr: whole("Price", 0, 1_000_000),
  durationMin: whole("Duration", 5, 480).multipleOf(5, "Duration must be in steps of 5 minutes"),
  photoUrl,
  active: z.boolean().default(true),
});

export const staffInput = z.object({
  nameEn: required("Name"),
  nameGu: optional(),
  photoUrl,
  active: z.boolean().default(true),
  weeklyOff: z.array(whole("Weekday", 0, 6)).max(7).default([]).refine(unique, "Weekly off days repeat"),
  serviceIds: z.array(z.uuid("Unknown service")).max(500).default([]).refine(unique, "Services repeat"),
  leaves: z.array(
    z.object({ startDate: isoDate, endDate: isoDate })
      .refine((l) => l.endDate >= l.startDate, "Leave cannot end before it starts"),
  ).max(200).default([]),
});

export const timingsInput = z.object({
  hours: z.array(
    z.object({ weekday: whole("Weekday", 0, 6), opensAt: clock, closesAt: clock, closed: z.boolean() })
      .refine((h) => h.closed || h.closesAt > h.opensAt, "Closing time must be after opening time"),
  ).length(7, "All seven days are needed")
    .refine((days) => unique(days.map((d) => d.weekday)), "A weekday repeats"),
  holidays: z.array(z.object({ date: isoDate, reason: optional(120) })).max(200)
    .refine((days) => unique(days.map((d) => d.date)), "The same holiday date is entered twice"),
});

const serviceIds = z.array(z.uuid("Unknown service"))
  .min(1, "Choose at least one service")
  .max(20, "Too many services")
  .refine(unique, "Services repeat");

// "any" or nothing means the salon picks the staff member.
const anyStaff = z.union([z.literal("any"), z.literal(""), z.uuid("Unknown staff member")])
  .nullish()
  .transform((v) => (v && v !== "any" ? v : null));

const phone = z.string({ error: "WhatsApp number is required" }).max(30)
  .transform((value, ctx) => {
    const normal = normalizePhone(value);
    if (!normal) {
      ctx.addIssue({ code: "custom", message: "Enter a valid WhatsApp number" });
      return z.NEVER;
    }
    return normal;
  });

const commaList = z.preprocess((v) => (typeof v === "string" ? v.split(",").filter(Boolean) : v), serviceIds);

export const slotQuery = z.object({
  serviceIds: commaList,
  staffId: anyStaff,
  date: isoDate,
});

export const adminSlotQuery = z.object({
  serviceIds: z.preprocess((v) => (typeof v === "string" ? v.split(",").filter(Boolean) : []), z.array(z.uuid()).max(20)),
  staffId: anyStaff,
  date: isoDate,
  bookingId: z.uuid().optional(),
});

export const bookingInput = z.object({
  serviceIds,
  staffId: anyStaff,
  date: isoDate,
  time: clock,
  customerName: required("Name", 60),
  phone,
  language: z.enum(["en", "gu"]).default("en"),
});

export const rescheduleInput = z.object({
  staffId: z.uuid("Choose a staff member"),
  date: isoDate,
  time: clock,
});

export const statusInput = z.object({ status: z.enum(["cancelled", "completed", "no_show"]) });

const blank = (v: unknown) => (v === "" ? undefined : v);

export const bookingFilter = z.object({
  from: z.preprocess(blank, isoDate.optional()),
  to: z.preprocess(blank, isoDate.optional()),
  staffId: z.preprocess(blank, z.uuid().optional()),
  status: z.preprocess(blank, z.enum(["confirmed", "cancelled", "completed", "no_show"]).optional()),
  phone: z.preprocess(blank, z.string().max(30).optional()),
});

export const blockInput = z.object({ phone, reason: optional(200) });

export const offerInput = z.object({
  titleEn: required("Title"),
  titleGu: optional(),
  descriptionEn: z.string().trim().max(600, "Description is too long").default(""),
  descriptionGu: optional(600),
  imageUrl: photoUrl,
  startsOn: isoDate,
  endsOn: isoDate,
  active: z.boolean().default(true),
}).refine((o) => o.endsOn >= o.startsOn, "The offer cannot end before it starts");

// Links shown on the website: only web addresses, so nothing like "javascript:" gets in.
const link = z.preprocess(
  (v) => (typeof v === "string" ? v.trim() || null : v),
  z.url({ protocol: /^https?$/, error: "Links must start with https://" }).max(500).nullish(),
).transform((v) => v ?? null);

export const contentInput = z.object({
  salonNameEn: optional(60),
  salonNameGu: optional(60),
  logoUrl: photoUrl,
  bannerTitleEn: optional(100),
  bannerTitleGu: optional(100),
  bannerTextEn: optional(300),
  bannerTextGu: optional(300),
  bannerImageUrl: photoUrl,
  aboutEn: optional(3000),
  aboutGu: optional(3000),
  addressEn: optional(300),
  addressGu: optional(300),
  phone: z.string().trim().regex(/^(\+?[\d ()-]{6,20})?$/, "Enter a valid phone number")
    .nullish().transform((v) => v || null),
  instagramUrl: link,
  facebookUrl: link,
  youtubeUrl: link,
  gallery: z.array(z.object({
    imageUrl: z.url({ protocol: /^https?$/, error: "Photo address is not valid" }).max(500),
    captionEn: optional(120),
    captionGu: optional(120),
  })).max(60, "The gallery can hold 60 photos"),
});

export type OfferInput = z.infer<typeof offerInput>;
export type ContentInput = z.infer<typeof contentInput>;
export type ServiceInput = z.infer<typeof serviceInput>;
export type StaffInput = z.infer<typeof staffInput>;
export type TimingsInput = z.infer<typeof timingsInput>;

export function parse<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) throw new HttpError(400, result.error.issues[0]?.message ?? "Invalid input");
  return result.data;
}

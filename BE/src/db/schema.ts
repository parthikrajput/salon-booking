import { sql } from "drizzle-orm";
import {
  boolean, check, date, index, integer, pgEnum, pgTable, primaryKey,
  smallint, text, time, timestamp, unique, uuid,
} from "drizzle-orm/pg-core";

export const language = pgEnum("language", ["en", "gu"]);
export const bookingStatus = pgEnum("booking_status", ["confirmed", "cancelled", "completed", "no_show"]);
export const bookingSource = pgEnum("booking_source", ["online", "admin"]);
export const messageKind = pgEnum("message_kind", [
  "confirmation", "reminder_2h", "reminder_30m", "cancellation", "owner_new", "owner_cancel",
]);
export const messageStatus = pgEnum("message_status", ["pending", "sent", "failed", "skipped"]);

const id = () => uuid().primaryKey().defaultRandom();
const instant = (name: string) => timestamp(name, { withTimezone: true });

export const services = pgTable("services", {
  id: id(),
  nameEn: text("name_en").notNull(),
  nameGu: text("name_gu"),
  categoryEn: text("category_en").notNull(),
  categoryGu: text("category_gu"),
  priceInr: integer("price_inr").notNull(),
  durationMin: integer("duration_min").notNull(),
  photoUrl: text("photo_url"),
  active: boolean("active").notNull().default(true),
}, (t) => [
  check("services_price_check", sql`${t.priceInr} >= 0`),
  check("services_duration_check", sql`${t.durationMin} > 0`),
]);

export const staff = pgTable("staff", {
  id: id(),
  nameEn: text("name_en").notNull(),
  nameGu: text("name_gu"),
  photoUrl: text("photo_url"),
  // 0 = Sunday ... 6 = Saturday
  weeklyOff: smallint("weekly_off").array().notNull().default(sql`'{}'::smallint[]`),
  active: boolean("active").notNull().default(true),
});

export const staffServices = pgTable("staff_services", {
  staffId: uuid("staff_id").notNull().references(() => staff.id, { onDelete: "cascade" }),
  serviceId: uuid("service_id").notNull().references(() => services.id, { onDelete: "cascade" }),
}, (t) => [primaryKey({ columns: [t.staffId, t.serviceId] })]);

export const staffLeaves = pgTable("staff_leaves", {
  id: id(),
  staffId: uuid("staff_id").notNull().references(() => staff.id, { onDelete: "cascade" }),
  startDate: date("start_date").notNull(),
  endDate: date("end_date").notNull(),
}, (t) => [check("staff_leaves_dates_check", sql`${t.endDate} >= ${t.startDate}`)]);

export const bookings = pgTable("bookings", {
  id: id(),
  token: text("token").notNull().unique(),
  staffId: uuid("staff_id").notNull().references(() => staff.id, { onDelete: "restrict" }),
  customerName: text("customer_name").notNull(),
  phone: text("phone").notNull(),
  language: language("language").notNull().default("en"),
  startsAt: instant("starts_at").notNull(),
  endsAt: instant("ends_at").notNull(),
  status: bookingStatus("status").notNull().default("confirmed"),
  source: bookingSource("source").notNull().default("online"),
  createdAt: instant("created_at").notNull().defaultNow(),
}, (t) => [
  check("bookings_time_check", sql`${t.endsAt} > ${t.startsAt}`),
  check("bookings_phone_check", sql`${t.phone} ~ '^\\+[1-9][0-9]{7,14}$'`),
  index("bookings_starts_at_idx").on(t.startsAt),
  index("bookings_phone_idx").on(t.phone),
]);

export const bookingServices = pgTable("booking_services", {
  id: id(),
  bookingId: uuid("booking_id").notNull().references(() => bookings.id, { onDelete: "cascade" }),
  serviceId: uuid("service_id").references(() => services.id, { onDelete: "set null" }),
  nameEn: text("name_en").notNull(),
  nameGu: text("name_gu"),
  priceInr: integer("price_inr").notNull(),
  durationMin: integer("duration_min").notNull(),
});

export const messages = pgTable("messages", {
  id: id(),
  bookingId: uuid("booking_id").notNull().references(() => bookings.id, { onDelete: "cascade" }),
  kind: messageKind("kind").notNull(),
  recipient: text("recipient").notNull(),
  status: messageStatus("status").notNull().default("pending"),
  attempts: integer("attempts").notNull().default(0),
  sendAt: instant("send_at").notNull(),
  sentAt: instant("sent_at"),
  error: text("error"),
}, (t) => [
  unique("messages_booking_kind_unique").on(t.bookingId, t.kind),
  index("messages_due_idx").on(t.status, t.sendAt),
]);

export const offers = pgTable("offers", {
  id: id(),
  titleEn: text("title_en").notNull(),
  titleGu: text("title_gu"),
  descriptionEn: text("description_en").notNull().default(""),
  descriptionGu: text("description_gu"),
  imageUrl: text("image_url"),
  startsOn: date("starts_on").notNull(),
  endsOn: date("ends_on").notNull(),
  active: boolean("active").notNull().default(true),
}, (t) => [check("offers_dates_check", sql`${t.endsOn} >= ${t.startsOn}`)]);

export const galleryImages = pgTable("gallery_images", {
  id: id(),
  imageUrl: text("image_url").notNull(),
  captionEn: text("caption_en"),
  captionGu: text("caption_gu"),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const siteContent = pgTable("site_content", {
  key: text("key").primaryKey(),
  valueEn: text("value_en").notNull().default(""),
  valueGu: text("value_gu"),
});

export const businessHours = pgTable("business_hours", {
  weekday: smallint("weekday").primaryKey(),
  opensAt: time("opens_at").notNull(),
  closesAt: time("closes_at").notNull(),
  closed: boolean("closed").notNull().default(false),
}, (t) => [
  check("business_hours_weekday_check", sql`${t.weekday} between 0 and 6`),
  check("business_hours_time_check", sql`${t.closed} or ${t.closesAt} > ${t.opensAt}`),
]);

export const holidays = pgTable("holidays", {
  date: date("date").primaryKey(),
  reason: text("reason"),
});

export const blockedNumbers = pgTable("blocked_numbers", {
  phone: text("phone").primaryKey(),
  reason: text("reason"),
  createdAt: instant("created_at").notNull().defaultNow(),
}, (t) => [check("blocked_numbers_phone_check", sql`${t.phone} ~ '^\\+[1-9][0-9]{7,14}$'`)]);

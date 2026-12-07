import { and, asc, count, desc, eq, gt, gte, inArray, like, lt, sql } from "drizzle-orm";
import { blockedNumbers, bookings, bookingServices, messages, staff } from "../db/schema.js";
import type { Database } from "../db/types.js";
import { setStatus } from "./booking.js";
import { HttpError } from "./errors.js";
import { todayInSalon } from "./salon.js";
import { addDays, instantAt } from "./slots.js";

type Status = (typeof bookings.$inferSelect)["status"];

async function withDetails(db: Database, rows: (typeof bookings.$inferSelect)[]) {
  if (rows.length === 0) return [];
  const lines = await db.select().from(bookingServices)
    .where(inArray(bookingServices.bookingId, rows.map((r) => r.id)));
  const people = await db.select().from(staff);
  return rows.map((row) => {
    const person = people.find((p) => p.id === row.staffId)!;
    const own = lines.filter((l) => l.bookingId === row.id);
    return {
      ...row,
      staffName: person.nameEn,
      staffNameGu: person.nameGu,
      services: own.map(({ nameEn, nameGu, priceInr, durationMin }) => ({ nameEn, nameGu, priceInr, durationMin })),
      totalInr: own.reduce((sum, l) => sum + l.priceInr, 0),
    };
  });
}

// What the holder of the private link may see: no phone number or internal ids.
export async function getByToken(db: Database, token: string, now: Date) {
  const rows = await db.select().from(bookings).where(eq(bookings.token, token));
  const [booking] = await withDetails(db, rows);
  if (!booking) throw new HttpError(404, "Booking not found");
  const { customerName, startsAt, endsAt, status, staffName, staffNameGu, services, totalInr } = booking;
  return {
    customerName, startsAt, endsAt, status, staffName, staffNameGu, services, totalInr,
    canCancel: status === "confirmed" && startsAt > now,
  };
}

export async function cancelByToken(db: Database, token: string, now: Date) {
  const [booking] = await db.select().from(bookings).where(eq(bookings.token, token));
  if (!booking) throw new HttpError(404, "Booking not found");
  if (booking.status !== "confirmed" || booking.startsAt <= now) {
    throw new HttpError(409, "This booking can no longer be cancelled", "too_late");
  }
  await setStatus(db, booking.id, "cancelled", now);
}

// Cancelled and no-show totals for each of these numbers.
async function history(db: Database, phones: string[]) {
  if (phones.length === 0) return new Map<string, { cancelled: number; noShow: number }>();
  const rows = await db.select({ phone: bookings.phone, status: bookings.status, total: count() })
    .from(bookings)
    .where(inArray(bookings.phone, phones))
    .groupBy(bookings.phone, bookings.status);
  const total = (phone: string, status: Status) =>
    Number(rows.find((r) => r.phone === phone && r.status === status)?.total ?? 0);
  return new Map(phones.map((p) => [p, { cancelled: total(p, "cancelled"), noShow: total(p, "no_show") }]));
}

async function forAdmin(db: Database, rows: (typeof bookings.$inferSelect)[]) {
  const detailed = await withDetails(db, rows);
  const phones = [...new Set(rows.map((r) => r.phone))];
  const past = await history(db, phones);
  const blocked = new Set((await db.select().from(blockedNumbers)).map((b) => b.phone));
  return detailed.map(({ token: _token, ...booking }) => ({
    ...booking,
    history: past.get(booking.phone)!,
    blocked: blocked.has(booking.phone),
  }));
}

export async function listBookings(db: Database, filter: {
  from?: string; to?: string; staffId?: string; status?: Status; phone?: string;
}) {
  const digits = filter.phone?.replace(/\D/g, "");
  const rows = await db.select().from(bookings).where(and(
    filter.from ? gte(bookings.startsAt, instantAt(filter.from, "00:00")) : undefined,
    filter.to ? lt(bookings.startsAt, instantAt(addDays(filter.to, 1), "00:00")) : undefined,
    filter.staffId ? eq(bookings.staffId, filter.staffId) : undefined,
    filter.status ? eq(bookings.status, filter.status) : undefined,
    digits ? like(bookings.phone, `%${digits}%`) : undefined,
  )).orderBy(asc(bookings.startsAt)).limit(300);
  return forAdmin(db, rows);
}

export async function dashboard(db: Database, now: Date) {
  const today = todayInSalon(now);
  const startOfToday = instantAt(today, "00:00");
  const tomorrow = instantAt(addDays(today, 1), "00:00");
  const weekEnd = instantAt(addDays(today, 8), "00:00");

  const rows = await db.select().from(bookings).where(and(
    gte(bookings.startsAt, startOfToday),
    lt(bookings.startsAt, weekEnd),
    sql`${bookings.status} <> 'cancelled'`,
  )).orderBy(asc(bookings.startsAt));
  const todays = rows.filter((r) => r.startsAt < tomorrow);
  const upcoming = rows.filter((r) => r.startsAt >= tomorrow && r.status === "confirmed");

  const people = await db.select().from(staff).where(eq(staff.active, true)).orderBy(asc(staff.nameEn));
  // Older failures are past appointments: nothing is left to do about them.
  const failed = await db.select({
    id: messages.id,
    kind: messages.kind,
    error: messages.error,
    customerName: bookings.customerName,
    phone: bookings.phone,
    startsAt: bookings.startsAt,
  }).from(messages)
    .innerJoin(bookings, eq(messages.bookingId, bookings.id))
    .where(and(eq(messages.status, "failed"), gte(bookings.startsAt, startOfToday)))
    .orderBy(asc(bookings.startsAt));

  return {
    today: await forAdmin(db, todays),
    upcoming: await forAdmin(db, upcoming),
    perStaff: people.map((p) => ({
      id: p.id,
      name: p.nameEn,
      today: todays.filter((r) => r.staffId === p.id).length,
      upcoming: upcoming.filter((r) => r.staffId === p.id).length,
    })),
    failedMessages: failed.length,
    failed,
  };
}

export async function listBlocked(db: Database, now: Date) {
  const numbers = await db.select().from(blockedNumbers).orderBy(desc(blockedNumbers.createdAt));
  const phones = numbers.map((n) => n.phone);
  const past = await history(db, phones);
  const upcoming = phones.length
    ? await db.select().from(bookings).where(and(
      inArray(bookings.phone, phones), eq(bookings.status, "confirmed"), gt(bookings.startsAt, now),
    )).orderBy(asc(bookings.startsAt))
    : [];
  const detailed = await forAdmin(db, upcoming);
  return numbers.map((n) => ({
    ...n,
    ...past.get(n.phone)!,
    upcoming: detailed.filter((b) => b.phone === n.phone),
  }));
}

export async function blockNumber(db: Database, phone: string, reason: string | null) {
  await db.insert(blockedNumbers).values({ phone, reason })
    .onConflictDoUpdate({ target: blockedNumbers.phone, set: { reason } });
}

export async function unblockNumber(db: Database, phone: string) {
  const rows = await db.delete(blockedNumbers).where(eq(blockedNumbers.phone, phone)).returning();
  if (rows.length === 0) throw new HttpError(404, "That number is not blocked");
}

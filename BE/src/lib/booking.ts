import { randomBytes } from "node:crypto";
import { and, asc, eq, gt, inArray, lt, ne, sql } from "drizzle-orm";
import {
  blockedNumbers, bookings, bookingServices, businessHours, holidays,
  services, staff, staffLeaves, staffServices,
} from "../db/schema.js";
import type { Database } from "../db/types.js";
import { HttpError } from "./errors.js";
import { moveReminders, queueCancellation, queueNewBooking } from "./reminders.js";
import { todayInSalon } from "./salon.js";
import { addDays, freeStarts, instantAt, weekdayOf } from "./slots.js";

export const ONLINE_DAYS_AHEAD = 30;
export const ADMIN_DAYS_AHEAD = 180;
export const ONLINE_LEAD_MIN = 15;
export const MAX_UPCOMING_PER_PHONE = 3;

export type Channel = "online" | "admin";
// What the booking needs: how long, and which services the staff member must do.
type Need = { durationMin: number; serviceIds: string[] };

const BLOCKING: ("confirmed" | "completed")[] = ["confirmed", "completed"];

export const slotTaken = () => new HttpError(409, "That time is no longer free", "slot_taken");

async function chosenServices(db: Database, ids: string[]) {
  const rows = await db.select().from(services)
    .where(and(inArray(services.id, ids), eq(services.active, true)));
  if (rows.length !== ids.length) throw new HttpError(400, "A chosen service is not available", "invalid");
  return ids.map((id) => rows.find((r) => r.id === id)!);
}

const totalMinutes = (rows: { durationMin: number }[]) => rows.reduce((sum, r) => sum + r.durationMin, 0);

// Active staff who can do every one of these services.
async function eligibleStaff(db: Database, serviceIds: string[], staffId: string | null) {
  const people = await db.select().from(staff)
    .where(and(eq(staff.active, true), staffId ? eq(staff.id, staffId) : undefined))
    .orderBy(asc(staff.nameEn), asc(staff.id));
  if (people.length === 0) return [];
  const links = await db.select().from(staffServices)
    .where(inArray(staffServices.staffId, people.map((p) => p.id)));
  return people.filter((person) =>
    serviceIds.every((id) => links.some((l) => l.staffId === person.id && l.serviceId === id)));
}

// Everything needed to work out free times for each day in [from, to].
async function loadCalendar(
  db: Database,
  need: Need,
  staffId: string | null,
  from: string,
  to: string,
  excludeBookingId?: string,
) {
  const people = await eligibleStaff(db, need.serviceIds, staffId);
  const hours = await db.select().from(businessHours);
  const closedDates = new Set((await db.select().from(holidays)).map((h) => h.date));
  const ids = people.map((p) => p.id);
  const leaves = ids.length ? await db.select().from(staffLeaves).where(inArray(staffLeaves.staffId, ids)) : [];
  const taken = ids.length
    ? await db.select({ staffId: bookings.staffId, startsAt: bookings.startsAt, endsAt: bookings.endsAt })
      .from(bookings)
      .where(and(
        inArray(bookings.staffId, ids),
        inArray(bookings.status, BLOCKING),
        lt(bookings.startsAt, instantAt(addDays(to, 1), "00:00")),
        gt(bookings.endsAt, instantAt(from, "00:00")),
        excludeBookingId ? ne(bookings.id, excludeBookingId) : undefined,
      ))
    : [];

  // Map of start time to the staff who are free then.
  return (date: string, notBefore: number) => {
    const free = new Map<string, string[]>();
    const day = hours.find((h) => h.weekday === weekdayOf(date));
    if (!day || day.closed || closedDates.has(date)) return free;

    for (const person of people) {
      if (person.weeklyOff.includes(weekdayOf(date))) continue;
      if (leaves.some((l) => l.staffId === person.id && l.startDate <= date && date <= l.endDate)) continue;
      const busy = taken.filter((t) => t.staffId === person.id)
        .map((t) => ({ start: t.startsAt.getTime(), end: t.endsAt.getTime() }));
      for (const time of freeStarts({
        date, opensAt: day.opensAt, closesAt: day.closesAt, durationMin: need.durationMin, busy, notBefore,
      })) {
        free.set(time, [...(free.get(time) ?? []), person.id]);
      }
    }
    return free;
  };
}

function dateWindow(channel: Channel, now: Date) {
  const today = todayInSalon(now);
  return {
    first: today,
    last: addDays(today, channel === "online" ? ONLINE_DAYS_AHEAD : ADMIN_DAYS_AHEAD),
    // Staff at the counter may record a walk-in that started earlier today.
    notBefore: channel === "online" ? now.getTime() + ONLINE_LEAD_MIN * 60_000 : 0,
  };
}

export async function findSlots(db: Database, query: {
  serviceIds: string[];
  staffId: string | null;
  date: string;
  channel: Channel;
  now: Date;
  // Rescheduling: keeps the booking's own length and ignores its current time.
  booking?: { id: string; need: Need };
}): Promise<{ slots: string[]; nextDate: string | null }> {
  const { first, last, notBefore } = dateWindow(query.channel, query.now);
  if (query.date < first || query.date > last) return { slots: [], nextDate: null };

  const need = query.booking?.need ?? {
    serviceIds: query.serviceIds,
    durationMin: totalMinutes(await chosenServices(db, query.serviceIds)),
  };
  const searchEnd = [addDays(query.date, ONLINE_DAYS_AHEAD), last].sort()[0]!;
  const freeOn = await loadCalendar(db, need, query.staffId, query.date, searchEnd, query.booking?.id);

  const slots = [...freeOn(query.date, notBefore).keys()].sort();
  if (slots.length > 0) return { slots, nextDate: null };

  for (let date = addDays(query.date, 1); date <= searchEnd; date = addDays(date, 1)) {
    if (freeOn(date, notBefore).size > 0) return { slots: [], nextDate: date };
  }
  return { slots: [], nextDate: null };
}

// Postgres refused the row because another booking overlaps it.
function isOverlap(error: unknown): boolean {
  const codes = [error, (error as { cause?: unknown }).cause].map((e) => (e as { code?: string } | undefined)?.code);
  return codes.includes("23P01") || codes.includes("40P01");
}

// Runs a write in its own savepoint so a refused slot leaves the transaction usable.
async function unlessOverlapping<T>(tx: Database, write: (inner: Database) => Promise<T>): Promise<T | null> {
  try {
    return await tx.transaction(write);
  } catch (error) {
    if (isOverlap(error)) return null;
    throw error;
  }
}

// Writes for one staff member take turns. Without this, simultaneous inserts deadlock on the
// overlap constraint and each waits a second or more. Released on commit or savepoint rollback.
const lockStaff = (db: Database, staffId: string) =>
  db.execute(sql`select pg_advisory_xact_lock(1, hashtext(${staffId}))`);

// The free staff member with the fewest bookings that day comes first.
async function leastBusyFirst(db: Database, staffIds: string[], date: string): Promise<string[]> {
  const rows = await db.select({ staffId: bookings.staffId }).from(bookings).where(and(
    inArray(bookings.staffId, staffIds),
    inArray(bookings.status, BLOCKING),
    gt(bookings.startsAt, instantAt(date, "00:00")),
    lt(bookings.startsAt, instantAt(addDays(date, 1), "00:00")),
  ));
  const count = (id: string) => rows.filter((r) => r.staffId === id).length;
  return [...staffIds].sort((a, b) => count(a) - count(b));
}

export async function createBooking(db: Database, input: {
  serviceIds: string[];
  staffId: string | null;
  date: string;
  time: string;
  customerName: string;
  phone: string;
  language: "en" | "gu";
}, channel: Channel, now: Date) {
  return db.transaction(async (tx) => {
    if (channel === "online") {
      // One booking at a time per number, so the limit below cannot be raced.
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${input.phone}))`);
      const [blocked] = await tx.select().from(blockedNumbers).where(eq(blockedNumbers.phone, input.phone));
      if (blocked) throw new HttpError(403, "Please call the salon to book.", "blocked");

      const upcoming = await tx.select({ id: bookings.id }).from(bookings).where(and(
        eq(bookings.phone, input.phone), eq(bookings.status, "confirmed"), gt(bookings.startsAt, now),
      ));
      if (upcoming.length >= MAX_UPCOMING_PER_PHONE) {
        throw new HttpError(429, "This number already has several upcoming bookings. Please call the salon.", "limit");
      }
    }

    const chosen = await chosenServices(tx, input.serviceIds);
    const durationMin = totalMinutes(chosen);
    const { first, last, notBefore } = dateWindow(channel, now);
    if (input.date < first || input.date > last) throw slotTaken();

    const need = { durationMin, serviceIds: input.serviceIds };
    const freeOn = await loadCalendar(tx, need, input.staffId, input.date, input.date);
    const candidates = freeOn(input.date, notBefore).get(input.time);
    if (!candidates) throw slotTaken();

    const startsAt = instantAt(input.date, input.time);
    const endsAt = new Date(startsAt.getTime() + durationMin * 60_000);

    for (const staffId of await leastBusyFirst(tx, candidates, input.date)) {
      const booking = await unlessOverlapping(tx, async (inner) => {
        await lockStaff(inner, staffId);
        const [row] = await inner.insert(bookings).values({
          token: randomBytes(24).toString("base64url"),
          staffId,
          customerName: input.customerName,
          phone: input.phone,
          language: input.language,
          startsAt,
          endsAt,
          source: channel,
        }).returning();
        await inner.insert(bookingServices).values(chosen.map((s) => ({
          bookingId: row!.id,
          serviceId: s.id,
          nameEn: s.nameEn,
          nameGu: s.nameGu,
          priceInr: s.priceInr,
          durationMin: s.durationMin,
        })));
        return row!;
      });
      if (booking) {
        await queueNewBooking(tx, booking, now);
        return booking;
      }
    }
    throw slotTaken();
  });
}

export async function bookingNeed(db: Database, bookingId: string) {
  const [booking] = await db.select().from(bookings).where(eq(bookings.id, bookingId));
  if (!booking) throw new HttpError(404, "Booking not found");
  const lines = await db.select().from(bookingServices).where(eq(bookingServices.bookingId, bookingId));
  return {
    booking,
    need: {
      durationMin: Math.round((booking.endsAt.getTime() - booking.startsAt.getTime()) / 60_000),
      serviceIds: lines.flatMap((l) => (l.serviceId ? [l.serviceId] : [])),
    },
  };
}

export async function reschedule(
  db: Database,
  bookingId: string,
  to: { staffId: string; date: string; time: string },
  now: Date,
) {
  await db.transaction(async (tx) => {
    const { booking, need } = await bookingNeed(tx, bookingId);
    if (booking.status !== "confirmed") throw new HttpError(409, "Only a confirmed booking can be rescheduled");

    const { first, last, notBefore } = dateWindow("admin", now);
    if (to.date < first || to.date > last) throw slotTaken();
    const freeOn = await loadCalendar(tx, need, to.staffId, to.date, to.date, bookingId);
    if (!freeOn(to.date, notBefore).get(to.time)) throw slotTaken();

    const startsAt = instantAt(to.date, to.time);
    const moved = await unlessOverlapping(tx, async (inner) => {
      await lockStaff(inner, to.staffId);
      return inner.update(bookings)
        .set({ staffId: to.staffId, startsAt, endsAt: new Date(startsAt.getTime() + need.durationMin * 60_000) })
        .where(eq(bookings.id, bookingId))
        .returning({ id: bookings.id });
    });
    if (!moved) throw slotTaken();
    // Only a new time: moving to another staff member must not repeat a sent reminder.
    if (startsAt.getTime() !== booking.startsAt.getTime()) {
      await moveReminders(tx, { ...booking, startsAt }, now);
    }
  });
}

export async function setStatus(
  db: Database,
  bookingId: string,
  status: "cancelled" | "completed" | "no_show",
  now: Date,
) {
  await db.transaction(async (tx) => {
    const [booking] = await tx.select().from(bookings).where(eq(bookings.id, bookingId)).for("update");
    if (!booking) throw new HttpError(404, "Booking not found");

    if (status === "cancelled") {
      if (booking.status !== "confirmed") throw new HttpError(409, "Only a confirmed booking can be cancelled");
    } else {
      // Completed and no-show can correct each other, but not revive a cancelled booking.
      if (booking.status === "cancelled") throw new HttpError(409, "This booking was cancelled");
      if (booking.startsAt > now) throw new HttpError(409, "This appointment has not started yet");
    }

    const changed = await unlessOverlapping(tx, (inner) =>
      inner.update(bookings).set({ status }).where(eq(bookings.id, bookingId)).returning({ id: bookings.id }));
    if (!changed) throw new HttpError(409, "Another booking now uses that time");
    if (status === "cancelled") await queueCancellation(tx, booking, now);
  });
}

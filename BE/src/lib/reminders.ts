// Messages are saved with the booking and sent by a job, so a slow or failing
// WhatsApp never blocks a booking.
import { and, asc, eq, inArray, lte, sql } from "drizzle-orm";
import { bookings, bookingServices, messages, staff } from "../db/schema.js";
import type { Database } from "../db/types.js";
import { buildMessage, type MessageKind, type Sender } from "./whatsapp.js";

// The first try and 3 retries.
export const MAX_ATTEMPTS = 4;
// Longer than a send can take, so two runs never send the same message together.
export const RETRY_MIN = 2;
// The owner's number is looked up when sending, so it can be added or changed later.
const OWNER = "owner";

const REMINDERS = [["reminder_2h", 120], ["reminder_30m", 30]] as const;

type Booking = { id: string; phone: string; startsAt: Date };

const before = (startsAt: Date, minutes: number) => new Date(startsAt.getTime() - minutes * 60_000);

export async function queueNewBooking(db: Database, booking: Booking, now: Date) {
  const row = (kind: MessageKind, recipient: string, sendAt: Date) => ({ bookingId: booking.id, kind, recipient, sendAt });
  await db.insert(messages).values([
    row("confirmation", booking.phone, now),
    row("owner_new", OWNER, now),
    ...REMINDERS
      .filter(([, minutes]) => before(booking.startsAt, minutes) > now)
      .map(([kind, minutes]) => row(kind, booking.phone, before(booking.startsAt, minutes))),
  ]);
}

export async function queueCancellation(db: Database, booking: Booking, now: Date) {
  await db.update(messages).set({ status: "skipped" }).where(and(
    eq(messages.bookingId, booking.id),
    eq(messages.status, "pending"),
    inArray(messages.kind, ["confirmation", "reminder_2h", "reminder_30m"]),
  ));
  await db.insert(messages).values([
    { bookingId: booking.id, kind: "cancellation", recipient: booking.phone, sendAt: now },
    { bookingId: booking.id, kind: "owner_cancel", recipient: OWNER, sendAt: now },
  ]).onConflictDoNothing();
}

// booking carries the new start time.
export async function moveReminders(db: Database, booking: Booking, now: Date) {
  for (const [kind, minutes] of REMINDERS) {
    const sendAt = before(booking.startsAt, minutes);
    if (sendAt > now) {
      const fresh = { sendAt, status: "pending" as const, attempts: 0, sentAt: null, error: null };
      await db.insert(messages)
        .values({ bookingId: booking.id, kind, recipient: booking.phone, ...fresh })
        .onConflictDoUpdate({ target: [messages.bookingId, messages.kind], set: fresh });
    } else {
      await db.update(messages).set({ status: "skipped" }).where(and(
        eq(messages.bookingId, booking.id), eq(messages.kind, kind), eq(messages.status, "pending"),
      ));
    }
  }
}

export type MessageJobDeps = {
  db: Database;
  send: Sender;
  ownerPhone: string | null;
  // Address of the website, for the private link.
  siteUrl: string;
};

// Why a message should not go out any more.
function obsolete(
  kind: MessageKind,
  booking: typeof bookings.$inferSelect,
  attempt: number,
  now: Date,
): boolean {
  const started = booking.startsAt <= now;
  if (kind === "owner_new" || kind === "owner_cancel") return started && attempt > 1;
  if (started) return true;
  if (kind === "cancellation") return false;
  if (booking.status !== "confirmed") return true;
  // Too late to be a 2 hour reminder; the 30 minute one covers it.
  return kind === "reminder_2h" && before(booking.startsAt, 30) <= now;
}

export async function sendDueMessages({ db, send, ownerPhone, siteUrl }: MessageJobDeps, now: Date) {
  const due = await db.select({ id: messages.id }).from(messages)
    .where(and(eq(messages.status, "pending"), lte(messages.sendAt, now)))
    .orderBy(asc(messages.sendAt))
    .limit(25);

  for (const { id } of due) {
    // Claiming moves sendAt forward, so no other run picks this message up meanwhile.
    const retryAt = new Date(now.getTime() + RETRY_MIN * 60_000);
    const [message] = await db.update(messages)
      .set({ attempts: sql`${messages.attempts} + 1`, sendAt: retryAt })
      .where(and(eq(messages.id, id), eq(messages.status, "pending"), lte(messages.sendAt, now)))
      .returning();
    if (!message) continue;

    // Only if nothing (a reschedule or cancellation) changed the message while we worked.
    const record = (result: Partial<typeof messages.$inferInsert>) => db.update(messages).set(result).where(and(
      eq(messages.id, id), eq(messages.status, "pending"),
      eq(messages.attempts, message.attempts), eq(messages.sendAt, retryAt),
    ));

    const [booking] = await db.select().from(bookings).where(eq(bookings.id, message.bookingId));
    if (!booking) continue;
    if (message.attempts > MAX_ATTEMPTS) {
      await record({ status: "failed" });
      continue;
    }
    if (obsolete(message.kind, booking, message.attempts, now)) {
      await record({ status: message.error ? "failed" : "skipped" });
      continue;
    }
    const to = message.recipient === OWNER ? ownerPhone : message.recipient;
    if (!to) {
      await record({ status: "skipped", error: "No owner number is set" });
      continue;
    }

    try {
      const [person] = await db.select().from(staff).where(eq(staff.id, booking.staffId));
      const lines = await db.select().from(bookingServices).where(eq(bookingServices.bookingId, booking.id));
      await send(buildMessage(message.kind, to, message.recipient === OWNER ? "en" : booking.language, {
        customerName: booking.customerName,
        phone: booking.phone,
        startsAt: booking.startsAt,
        services: lines,
        staff: person!,
        link: `${siteUrl}/booking/${booking.token}`,
      }));
      await record({ status: "sent", sentAt: now, error: null });
    } catch (error) {
      console.error(`Message ${message.kind} failed (attempt ${message.attempts}): ${(error as Error).message}`);
      await record({
        status: message.attempts >= MAX_ATTEMPTS ? "failed" : "pending",
        error: (error as Error).message.slice(0, 300),
      });
    }
  }
}

export function startMessageJob(deps: MessageJobDeps, everyMs = 15_000) {
  let running = false;
  const run = async () => {
    if (running) return;
    running = true;
    try {
      await sendDueMessages(deps, new Date());
    } catch (error) {
      console.error("Message job failed:", (error as Error).message);
    }
    running = false;
  };
  void run();
  return setInterval(run, everyMs);
}

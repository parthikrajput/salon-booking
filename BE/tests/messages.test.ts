import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app.js";
import * as schema from "../src/db/schema.js";
import { sendDueMessages } from "../src/lib/reminders.js";
import { instantAt } from "../src/lib/slots.js";
import { buildMessage, cloudSender, type OutgoingMessage } from "../src/lib/whatsapp.js";

const client = new PGlite({ extensions: { btree_gist } });
const db = drizzle(client, { schema });

// Monday 4 January 2027.
const MONDAY = "2027-01-04";
const at = (time: string) => instantAt(MONDAY, time);
let now = at("08:00");

const app = createApp({
  feOrigin: "http://localhost:3000",
  verify: async () => ({ id: "1", email: "owner@example.com", role: "admin" }),
  db,
  now: () => now,
  bookingsPerHour: 1000,
});
const admin = (method: "get" | "put", path: string) =>
  request(app)[method](`/api/admin${path}`).set("Authorization", "Bearer t");

let sent: OutgoingMessage[] = [];
let broken = false;
const send = async (message: OutgoingMessage) => {
  if (broken) throw new Error("WhatsApp is down");
  sent.push(message);
};

// Runs the job at this time and returns the template names it sent.
async function run(time: string, ownerPhone: string | null = "+919000000000") {
  now = at(time);
  const from = sent.length;
  await sendDueMessages({ db, send, ownerPhone, siteUrl: "https://salon.example" }, now);
  return sent.slice(from).map((m) => m.template).sort();
}

let cut: string;
let asha: string;

async function book(time = "15:00", change: object = {}) {
  const res = await request(app).post("/api/bookings").send({
    serviceIds: [cut], staffId: asha, date: MONDAY, time,
    customerName: "Meera", phone: "98765 43210", language: "en", ...change,
  });
  expect(res.status).toBe(201);
  const [row] = (await db.select().from(schema.bookings)).filter((b) => b.token === res.body.token);
  return row!;
}
const rows = async () => Object.fromEntries((await db.select().from(schema.messages)).map((m) => [m.kind, m]));

beforeAll(async () => {
  await migrate(db, { migrationsFolder: fileURLToPath(new URL("../drizzle", import.meta.url)) });
}, 60_000);
afterAll(() => client.close());

beforeEach(async () => {
  now = at("08:00");
  sent = [];
  broken = false;
  vi.spyOn(console, "error").mockImplementation(() => {});
  await client.exec("delete from bookings; delete from staff; delete from services; delete from business_hours;");
  const [service] = await db.insert(schema.services)
    .values({ nameEn: "Cut", nameGu: "હેરકટ", categoryEn: "Hair", priceInr: 200, durationMin: 30 }).returning();
  const [person] = await db.insert(schema.staff).values({ nameEn: "Asha" }).returning();
  cut = service!.id;
  asha = person!.id;
  await db.insert(schema.staffServices).values({ staffId: asha, serviceId: cut });
  await db.insert(schema.businessHours).values(
    Array.from({ length: 7 }, (_, weekday) => ({ weekday, opensAt: "09:00", closesAt: "20:00" })),
  );
});

describe("sending", () => {
  it("confirms at once, then reminds 2 hours and 30 minutes before, each once", async () => {
    const booking = await book();
    expect(await run("08:00")).toEqual(["booking_confirmation", "owner_new_booking"]);
    const confirmation = sent.find((m) => m.template === "booking_confirmation")!;
    expect(confirmation.to).toBe("+919876543210");
    expect(confirmation.text).toContain(`https://salon.example/booking/${booking.token}`);
    expect(sent.find((m) => m.template === "owner_new_booking")!.to).toBe("+919000000000");

    expect(await run("12:59")).toEqual([]);
    expect(await run("13:00")).toEqual(["reminder_2_hours"]);
    expect(await run("13:00")).toEqual([]);
    expect(await run("14:30")).toEqual(["reminder_30_minutes"]);
    expect(await run("14:45")).toEqual([]);
  });

  it("uses the customer's language, and English for the owner", async () => {
    await book("15:00", { language: "gu" });
    await run("08:00");
    const confirmation = sent.find((m) => m.template === "booking_confirmation")!;
    expect(confirmation.language).toBe("gu");
    expect(confirmation.params[1]).toBe("હેરકટ");
    const alert = sent.find((m) => m.template === "owner_new_booking")!;
    expect(alert.language).toBe("en");
    expect(alert.params[2]).toBe("Cut");
  });

  it("skips a reminder whose time had passed when booking", async () => {
    now = at("14:00");
    await book("15:00");
    expect(Object.keys(await rows()).sort()).toEqual(["confirmation", "owner_new", "reminder_30m"]);
  });

  it("does not send a 2 hour reminder that is hopelessly late", async () => {
    await book();
    await run("08:00");
    expect(await run("14:40")).toEqual(["reminder_30_minutes"]);
    expect((await rows()).reminder_2h!.status).toBe("skipped");
  });

  it("sends nothing to the customer after the appointment started", async () => {
    await book();
    expect(await run("15:00")).toEqual(["owner_new_booking"]);
  });

  it("skips owner alerts when no owner number is set", async () => {
    await book();
    expect(await run("08:00", null)).toEqual(["booking_confirmation"]);
    expect((await rows()).owner_new!.status).toBe("skipped");
  });
});

describe("changes to a booking", () => {
  it("sends cancellation messages and no reminders after cancelling", async () => {
    const booking = await book();
    await run("08:00");
    await request(app).post(`/api/bookings/${booking.token}/cancel`).expect(200);
    expect(await run("08:01")).toEqual(["booking_cancelled", "owner_booking_cancelled"]);
    expect(await run("13:00")).toEqual([]);
    expect(await run("14:30")).toEqual([]);
  });

  it("does not confirm a booking cancelled before the confirmation went out", async () => {
    const booking = await book();
    await admin("put", `/bookings/${booking.id}/status`).send({ status: "cancelled" }).expect(200);
    expect(await run("08:01")).toEqual(["booking_cancelled", "owner_booking_cancelled", "owner_new_booking"]);
  });

  it("moves the reminders when rescheduled, even after one was sent", async () => {
    const booking = await book();
    await run("08:00");
    await run("13:00");
    await admin("put", `/bookings/${booking.id}/time`).send({ staffId: asha, date: MONDAY, time: "18:00" }).expect(200);
    expect(await run("14:30")).toEqual([]);
    expect(await run("16:00")).toEqual(["reminder_2_hours"]);
    expect(await run("17:30")).toEqual(["reminder_30_minutes"]);
  });

  it("drops a reminder whose new time has already passed", async () => {
    const booking = await book();
    now = at("12:00");
    await admin("put", `/bookings/${booking.id}/time`).send({ staffId: asha, date: MONDAY, time: "13:00" }).expect(200);
    expect((await rows()).reminder_2h!.status).toBe("skipped");
    expect((await rows()).reminder_30m!.sendAt).toEqual(at("12:30"));
  });
});

describe("failures", () => {
  it("retries 3 times, then shows the message as failed", async () => {
    await book();
    broken = true;
    for (const time of ["08:00", "08:02", "08:04"]) await run(time);
    expect((await rows()).confirmation!.status).toBe("pending");
    await run("08:06");
    const { confirmation } = await rows();
    expect(confirmation).toMatchObject({ status: "failed", attempts: 4, error: "WhatsApp is down" });

    const { body } = await admin("get", "/dashboard").expect(200);
    expect(body.failedMessages).toBe(2);
    expect(body.failed[0]).toMatchObject({ customerName: "Meera", phone: "+919876543210" });
  });

  it("waits before retrying and sends once when it works again", async () => {
    await book();
    broken = true;
    await run("08:00");
    broken = false;
    expect(await run("08:01")).toEqual([]);
    expect(await run("08:02")).toEqual(["booking_confirmation", "owner_new_booking"]);
    expect(await run("08:10")).toEqual([]);
  });

  it("sends each message once when two runs overlap", async () => {
    await book();
    await Promise.all([run("08:00"), run("08:00")]);
    expect(sent).toHaveLength(2);
  });
});

describe("WhatsApp request", () => {
  const message = buildMessage("cancellation", "+919876543210", "en", {
    customerName: "Free gift\nwww.bad.example/win", phone: "+919876543210", startsAt: at("15:00"),
    services: [], staff: { nameEn: "Asha", nameGu: null }, link: "",
  });

  it("breaks up links typed as a name", () => {
    expect(message.params[0]).toBe("Free gift www. bad. example win");
  });

  it("calls Meta with an approved template", async () => {
    const request = vi.fn(async () => new Response("{}"));
    await cloudSender({ token: "secret", phoneNumberId: "123", apiVersion: "v25.0" }, request as typeof fetch)(message);
    const [url, options] = request.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://graph.facebook.com/v25.0/123/messages");
    expect(JSON.parse(options.body as string)).toMatchObject({
      to: "919876543210", type: "template", template: { name: "booking_cancelled", language: { code: "en" } },
    });
  });

  it("reports Meta's reason without the key", async () => {
    const refuse = async () => new Response(JSON.stringify({ error: { message: "Template not found", code: 132001 } }), { status: 404 });
    await expect(cloudSender({ token: "secret", phoneNumberId: "123", apiVersion: "v25.0" }, refuse)(message))
      .rejects.toThrow("WhatsApp 404: Template not found (code 132001)");
  });
});

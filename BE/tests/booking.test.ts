import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import * as schema from "../src/db/schema.js";
import { normalizePhone } from "../src/lib/phone.js";
import { freeStarts, instantAt } from "../src/lib/slots.js";

const client = new PGlite({ extensions: { btree_gist } });
const db = drizzle(client, { schema });

// Monday 4 January 2027, 08:00 in the salon.
const MONDAY = "2027-01-04";
const TUESDAY = "2027-01-05";
let now = instantAt(MONDAY, "08:00");

const makeApp = (bookingsPerHour = 1000) => createApp({
  feOrigin: "http://localhost:3000",
  verify: async () => ({ id: "1", email: "owner@example.com", role: "admin" }),
  db,
  now: () => now,
  bookingsPerHour,
});
const app = makeApp();

const admin = {
  get: (path: string) => request(app).get(`/api/admin${path}`).set("Authorization", "Bearer t"),
  post: (path: string, body: object) => request(app).post(`/api/admin${path}`).set("Authorization", "Bearer t").send(body),
  put: (path: string, body: object) => request(app).put(`/api/admin${path}`).set("Authorization", "Bearer t").send(body),
  del: (path: string) => request(app).delete(`/api/admin${path}`).set("Authorization", "Bearer t"),
};

let cut: string; // 30 minutes
let colour: string; // 60 minutes
let asha: string; // does both
let bina: string; // does only cut

const order = (change: object = {}) => ({
  serviceIds: [cut], staffId: asha, date: MONDAY, time: "10:00",
  customerName: "Meera", phone: "98765 43210", language: "en", ...change,
});
const book = (change: object = {}) => request(app).post("/api/bookings").send(order(change));
const slots = async (query: { serviceIds?: string[]; staffId?: string; date?: string } = {}) => {
  const res = await request(app).get("/api/slots").query({
    serviceIds: (query.serviceIds ?? [cut]).join(","), staffId: query.staffId ?? asha, date: query.date ?? MONDAY,
  });
  return res.body as { slots: string[]; nextDate: string | null };
};
const adminList = async () => (await admin.get("/bookings")).body as Record<string, any>[];

beforeAll(async () => {
  await migrate(db, { migrationsFolder: fileURLToPath(new URL("../drizzle", import.meta.url)) });
}, 60_000);
afterAll(() => client.close());

beforeEach(async () => {
  now = instantAt(MONDAY, "08:00");
  await client.exec(`delete from bookings; delete from staff; delete from services;
    delete from business_hours; delete from holidays; delete from blocked_numbers;`);
  const [a, b] = await db.insert(schema.services).values([
    { nameEn: "Cut", categoryEn: "Hair", priceInr: 200, durationMin: 30 },
    { nameEn: "Colour", categoryEn: "Hair", priceInr: 800, durationMin: 60 },
  ]).returning();
  const [c, d] = await db.insert(schema.staff).values([{ nameEn: "Asha" }, { nameEn: "Bina" }]).returning();
  cut = a!.id; colour = b!.id; asha = c!.id; bina = d!.id;
  await db.insert(schema.staffServices).values([
    { staffId: asha, serviceId: cut }, { staffId: asha, serviceId: colour }, { staffId: bina, serviceId: cut },
  ]);
  await db.insert(schema.businessHours).values(
    Array.from({ length: 7 }, (_, weekday) => ({ weekday, opensAt: "10:00", closesAt: "12:00" })),
  );
});

describe("slot arithmetic", () => {
  const day = { date: MONDAY, opensAt: "09:10", closesAt: "10:30", durationMin: 30, notBefore: 0 };

  it("starts on the quarter hour and ends by closing time", () => {
    expect(freeStarts({ ...day, busy: [] })).toEqual(["09:15", "09:30", "09:45", "10:00"]);
  });

  it("skips times that would overlap a booking", () => {
    const busy = [{ start: instantAt(MONDAY, "09:45").getTime(), end: instantAt(MONDAY, "10:00").getTime() }];
    expect(freeStarts({ ...day, busy })).toEqual(["09:15", "10:00"]);
  });
});

describe("free slots", () => {
  it("uses the total duration of the chosen services", async () => {
    expect((await slots()).slots).toEqual(["10:00", "10:15", "10:30", "10:45", "11:00", "11:15", "11:30"]);
    expect((await slots({ serviceIds: [cut, colour] })).slots).toEqual(["10:00", "10:15", "10:30"]);
  });

  it("offers only staff who can do every chosen service", async () => {
    expect((await slots({ serviceIds: [colour], staffId: bina })).slots).toEqual([]);
  });

  it("hides a busy time for that staff member only", async () => {
    expect((await book({ time: "10:30" })).status).toBe(201);
    expect((await slots()).slots).toEqual(["10:00", "11:00", "11:15", "11:30"]);
    expect((await slots({ staffId: bina })).slots).toContain("10:30");
    expect((await slots({ staffId: "any" })).slots).toContain("10:30");
  });

  it.each([
    ["a closed day", () => client.exec("update business_hours set closed = true where weekday = 1")],
    ["a holiday", () => db.insert(schema.holidays).values({ date: MONDAY })],
    ["weekly off", () => client.exec("update staff set weekly_off = '{1}' where name_en = 'Asha'")],
    ["leave", () => db.insert(schema.staffLeaves).values({ staffId: asha, startDate: MONDAY, endDate: MONDAY })],
  ])("offers nothing on %s and points to the next free date", async (_name, close) => {
    await close();
    expect(await slots()).toEqual({ slots: [], nextDate: TUESDAY });
    expect((await book()).status).toBe(409);
  });

  it("does not offer times that have passed or are under 15 minutes away", async () => {
    now = instantAt(MONDAY, "11:00");
    expect((await slots()).slots).toEqual(["11:15", "11:30"]);
  });

  it("offers nothing before today or more than 30 days ahead", async () => {
    expect((await slots({ date: "2027-01-03" })).slots).toEqual([]);
    expect((await slots({ date: "2027-02-04" })).slots).toEqual([]);
    expect((await slots({ date: "2027-02-03" })).slots).not.toEqual([]);
  });
});

describe("booking", () => {
  it("saves the booking with a copy of price and duration", async () => {
    const res = await book({ serviceIds: [cut, colour], language: "gu" });
    expect(res.status).toBe(201);
    expect(res.body.token).toMatch(/^[\w-]{32}$/);
    await client.exec("update services set price_inr = 999");

    const [saved] = await adminList();
    expect(saved).toMatchObject({
      customerName: "Meera", phone: "+919876543210", language: "gu", source: "online",
      status: "confirmed", staffName: "Asha", totalInr: 1000,
    });
    expect(new Date(saved!.endsAt)).toEqual(instantAt(MONDAY, "11:30"));
  });

  it("refuses a second booking that overlaps", async () => {
    await book({ serviceIds: [colour] });
    const res = await book({ time: "10:30", phone: "9876500000" });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe("slot_taken");
  });

  it("gives only one of two simultaneous requests the slot", async () => {
    const results = await Promise.all([book(), book({ phone: "9876500000" })]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
  });

  it("assigns any-available to the staff member with fewer bookings", async () => {
    await book({ time: "10:00" });
    await book({ staffId: "any", time: "11:00" });
    expect((await adminList()).map((b) => b.staffName)).toEqual(["Asha", "Bina"]);
  });

  it("uses the other staff member when one is busy, then refuses", async () => {
    expect((await book({ staffId: "any" })).status).toBe(201);
    expect((await book({ staffId: "any" })).status).toBe(201);
    expect((await book({ staffId: "any" })).status).toBe(409);
    expect((await adminList()).map((b) => b.staffName).sort()).toEqual(["Asha", "Bina"]);
  });

  it("cannot book a hidden service or a disabled staff member", async () => {
    await client.exec("update staff set active = false where name_en = 'Asha'");
    expect((await book()).status).toBe(409);
    await client.exec("update services set active = false where name_en = 'Cut'");
    expect((await book({ staffId: bina })).status).toBe(400);
  });

  it.each(["10:05", "09:00", "11:45"])("refuses the time %s", async (time) => {
    expect((await book({ time })).status).toBe(409);
  });

  it.each([
    [{ customerName: " " }, "Name is required"],
    [{ phone: "12345" }, "Enter a valid WhatsApp number"],
    [{ serviceIds: [] }, "Choose at least one service"],
  ])("rejects %j", async (change, message) => {
    const res = await book(change);
    expect(res.status).toBe(400);
    expect(res.body.error).toBe(message);
  });
});

describe("private link", () => {
  it("shows the booking without the phone number and frees the slot on cancel", async () => {
    const { token } = (await book()).body;
    const view = await request(app).get(`/api/bookings/${token}`);
    expect(view.body).toMatchObject({ customerName: "Meera", staffName: "Asha", status: "confirmed", canCancel: true });
    expect(JSON.stringify(view.body)).not.toContain("9876543210");

    expect((await request(app).post(`/api/bookings/${token}/cancel`)).status).toBe(200);
    expect((await slots()).slots).toContain("10:00");
    expect((await request(app).post(`/api/bookings/${token}/cancel`)).status).toBe(409);
  });

  it("cannot cancel after the appointment has started", async () => {
    const { token } = (await book()).body;
    now = instantAt(MONDAY, "10:00");
    expect((await request(app).post(`/api/bookings/${token}/cancel`)).body.code).toBe("too_late");
  });

  it("shows nothing for a wrong link", async () => {
    await book();
    const res = await request(app).get("/api/bookings/wrong");
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "Booking not found" });
    expect((await request(app).post("/api/bookings/wrong/cancel")).status).toBe(404);
  });
});

describe("admin bookings", () => {
  it("records a walk-in that already started, under the same slot rules", async () => {
    now = instantAt(MONDAY, "10:20");
    expect((await book()).status).toBe(409);
    expect((await admin.post("/bookings", order())).status).toBe(201);
    expect((await admin.post("/bookings", order({ time: "10:15" }))).status).toBe(409);
    expect((await admin.post("/bookings", order({ time: "13:00" }))).status).toBe(409);
    expect((await adminList())[0]!.source).toBe("admin");
  });

  it("reschedules into a time that overlaps only itself", async () => {
    await admin.post("/bookings", order({ serviceIds: [colour] }));
    await admin.post("/bookings", order({ time: "11:00", phone: "9876500000" }));
    const [first] = await adminList();

    const free = await admin.get("/slots").query({ bookingId: first!.id, staffId: asha, date: MONDAY });
    expect(free.body.slots).toEqual(["10:00"]);

    const clash = await admin.put(`/bookings/${first!.id}/time`, { staffId: asha, date: MONDAY, time: "10:30" });
    expect(clash.status).toBe(409);
    const wrongStaff = await admin.put(`/bookings/${first!.id}/time`, { staffId: bina, date: MONDAY, time: "10:00" });
    expect(wrongStaff.status).toBe(409);
    const moved = await admin.put(`/bookings/${first!.id}/time`, { staffId: asha, date: TUESDAY, time: "10:15" });
    expect(moved.status).toBe(200);
    expect(new Date((await adminList())[1]!.endsAt)).toEqual(instantAt(TUESDAY, "11:15"));
  });

  it("marks completed or no-show only after the start, and counts them", async () => {
    await book();
    const [booking] = await adminList();
    const mark = (status: string) => admin.put(`/bookings/${booking!.id}/status`, { status });
    expect((await mark("no_show")).status).toBe(409);
    now = instantAt(MONDAY, "10:05");
    expect((await mark("no_show")).status).toBe(200);
    expect((await adminList())[0]!.history).toEqual({ cancelled: 0, noShow: 1 });
    expect((await mark("completed")).status).toBe(200);
    expect((await mark("cancelled")).status).toBe(409);
  });

  it("filters the list and totals the dashboard", async () => {
    await book();
    await book({ date: TUESDAY, staffId: bina, phone: "9876500000" });
    expect((await admin.get("/bookings").query({ from: TUESDAY })).body).toHaveLength(1);
    expect((await admin.get("/bookings").query({ staffId: asha, phone: "98765 43210" })).body).toHaveLength(1);
    expect((await admin.get("/bookings").query({ status: "cancelled" })).body).toEqual([]);

    const { body } = await admin.get("/dashboard");
    expect(body.today).toHaveLength(1);
    expect(body.upcoming).toHaveLength(1);
    expect(body.perStaff).toMatchObject([{ name: "Asha", today: 1, upcoming: 0 }, { name: "Bina", today: 0, upcoming: 1 }]);
    expect(body.failedMessages).toBe(0);
    expect(JSON.stringify(body)).not.toContain('"token"');
  });
});

describe("blocked numbers and limits", () => {
  it.each(["9876543210", "098765 43210", "+91 98765-43210", "919876543210", "00919876543210"])(
    "reads %s as the same number",
    (value) => expect(normalizePhone(value)).toBe("+919876543210"),
  );

  it.each(["", "12345", "5876543210", "+91 12345", "abcdefghij"])("rejects %j", (value) => {
    expect(normalizePhone(value)).toBeNull();
  });

  it("stops a blocked number in any format, but the admin can still book it", async () => {
    await book({ date: TUESDAY });
    expect((await admin.post("/blocked-numbers", { phone: "+91 98765 43210", reason: "fake" })).status).toBe(201);

    for (const phone of ["9876543210", "09876543210", "+919876543210"]) {
      const res = await book({ phone });
      expect(res.status).toBe(403);
      expect(res.body.error).toBe("Please call the salon to book.");
    }
    const { body } = await admin.get("/blocked-numbers");
    expect(body).toMatchObject([{ phone: "+919876543210", reason: "fake", upcoming: [{ customerName: "Meera" }] }]);
    expect((await admin.post("/bookings", order())).status).toBe(201);

    expect((await admin.del(`/blocked-numbers/${encodeURIComponent("+919876543210")}`)).status).toBe(200);
    expect((await book({ time: "11:00" })).status).toBe(201);
  });

  it("allows at most three upcoming online bookings per number", async () => {
    for (const time of ["10:00", "10:30", "11:00"]) expect((await book({ time })).status).toBe(201);
    const res = await book({ time: "11:30" });
    expect(res.status).toBe(429);
    expect(res.body.code).toBe("limit");
  });

  it("limits booking attempts from one network address", async () => {
    const strict = makeApp(2);
    const send = () => request(strict).post("/api/bookings").send(order());
    expect((await send()).status).toBe(201);
    expect((await send()).status).toBe(409);
    expect((await send()).body.code).toBe("rate");
  });
});

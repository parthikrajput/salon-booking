import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import * as schema from "../src/db/schema.js";
import type { ImageStorage } from "../src/lib/images.js";

const client = new PGlite({ extensions: { btree_gist } });
const db = drizzle(client, { schema });
const uploads: { name: string; type: string }[] = [];
const storage: ImageStorage = async (name, _data, type) => {
  uploads.push({ name, type });
  return `https://files.example/${name}`;
};
const app = createApp({
  feOrigin: "http://localhost:3000",
  verify: async () => ({ id: "1", email: "owner@example.com", role: "admin" }),
  db,
  storage,
});

const admin = {
  get: (path: string) => request(app).get(`/api/admin${path}`).set("Authorization", "Bearer t"),
  post: (path: string, body: object) => request(app).post(`/api/admin${path}`).set("Authorization", "Bearer t").send(body),
  put: (path: string, body: object) => request(app).put(`/api/admin${path}`).set("Authorization", "Bearer t").send(body),
};
const site = async () => (await request(app).get("/api/site")).body;

const service = { nameEn: "Haircut", categoryEn: "Hair", priceInr: 200, durationMin: 30 };
const week = Array.from({ length: 7 }, (_, weekday) => ({ weekday, opensAt: "09:00", closesAt: "21:00", closed: false }));
const missingId = "00000000-0000-4000-8000-000000000000";

beforeAll(async () => {
  await migrate(db, { migrationsFolder: fileURLToPath(new URL("../drizzle", import.meta.url)) });
}, 60_000);
afterAll(() => client.close());
beforeEach(async () => {
  await client.exec("delete from staff; delete from services; delete from business_hours; delete from holidays;");
});

describe("services", () => {
  it("adds and edits a service", async () => {
    const created = await admin.post("/services", { ...service, nameGu: "  " });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ nameEn: "Haircut", nameGu: null, active: true });

    const edited = await admin.put(`/services/${created.body.id}`, { ...service, priceInr: 250 });
    expect(edited.body.priceInr).toBe(250);
    expect((await site()).services).toMatchObject([{ nameEn: "Haircut", priceInr: 250 }]);
  });

  it("does not show a hidden service on the website", async () => {
    const { body } = await admin.post("/services", service);
    await admin.put(`/services/${body.id}`, { ...service, active: false });
    expect((await site()).services).toEqual([]);
    expect((await admin.get("/services")).body).toHaveLength(1);
  });

  it.each([
    [{ nameEn: " " }, "Name is required"],
    [{ priceInr: -1 }, "Price must be at least 0"],
    [{ priceInr: "200" }, "Price must be a number"],
    [{ durationMin: 0 }, "Duration must be at least 5"],
    [{ durationMin: 32 }, "Duration must be in steps of 5 minutes"],
    [{ photoUrl: "javascript:alert(1)" }, "Photo address is not valid"],
  ])("rejects %j", async (change, message) => {
    const res = await admin.post("/services", { ...service, ...change });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe(message);
  });

  it("answers 404 for an unknown service", async () => {
    expect((await admin.put(`/services/${missingId}`, service)).status).toBe(404);
    expect((await admin.put("/services/abc", service)).status).toBe(404);
  });
});

describe("staff", () => {
  it("saves services, weekly off and leave, and replaces them on edit", async () => {
    const cut = (await admin.post("/services", service)).body;
    const created = await admin.post("/staff", {
      nameEn: "Ravi", serviceIds: [cut.id], weeklyOff: [2],
      leaves: [{ startDate: "2027-01-10", endDate: "2027-01-12" }],
    });
    expect(created.status).toBe(201);
    expect((await admin.get("/staff")).body).toMatchObject([
      { nameEn: "Ravi", serviceIds: [cut.id], weeklyOff: [2], leaves: [{ startDate: "2027-01-10", endDate: "2027-01-12" }] },
    ]);

    await admin.put(`/staff/${created.body.id}`, { nameEn: "Ravi", active: false });
    expect((await admin.get("/staff")).body).toMatchObject([{ active: false, serviceIds: [], leaves: [] }]);
  });

  it.each([
    [{ weeklyOff: [7] }, "Weekday must be at most 6"],
    [{ weeklyOff: [1, 1] }, "Weekly off days repeat"],
    [{ leaves: [{ startDate: "2027-01-12", endDate: "2027-01-10" }] }, "Leave cannot end before it starts"],
    [{ leaves: [{ startDate: "2027-02-30", endDate: "2027-03-01" }] }, "Enter a valid date"],
    [{ serviceIds: [missingId] }, "Unknown service"],
  ])("rejects %j and saves nothing", async (change, message) => {
    const res = await admin.post("/staff", { nameEn: "Ravi", ...change });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe(message);
    expect((await admin.get("/staff")).body).toEqual([]);
  });

  it("gives the website only what booking needs, and no disabled staff", async () => {
    await admin.post("/staff", { nameEn: "Ravi", weeklyOff: [1], leaves: [{ startDate: "2999-01-01", endDate: "2999-01-02" }] });
    await admin.post("/staff", { nameEn: "Gone", active: false });
    const people = (await site()).staff;
    expect(people).toHaveLength(1);
    expect(Object.keys(people[0]).sort()).toEqual(["id", "nameEn", "nameGu", "photoUrl", "serviceIds"]);
  });
});

describe("opening hours and holidays", () => {
  it("saves hours and holidays and shows only upcoming holidays on the website", async () => {
    const hours = week.map((d) => (d.weekday === 0 ? { ...d, closed: true } : d));
    const res = await admin.put("/timings", {
      hours, holidays: [{ date: "2000-01-01", reason: "Old" }, { date: "2999-01-01", reason: "Festival" }],
    });
    expect(res.status).toBe(200);
    const data = await site();
    expect(data.hours).toHaveLength(7);
    expect(data.hours[0]).toMatchObject({ weekday: 0, closed: true, opensAt: "09:00" });
    expect(data.holidays).toEqual([{ date: "2999-01-01", reason: "Festival" }]);
    expect((await admin.get("/timings")).body.holidays).toHaveLength(2);
  });

  it.each(["08:00", "09:00"])("rejects closing at %s when opening at 09:00, keeping old hours", async (closesAt) => {
    await admin.put("/timings", { hours: week, holidays: [] });
    const bad = week.map((d) => (d.weekday === 3 ? { ...d, closesAt } : d));
    const res = await admin.put("/timings", { hours: bad, holidays: [] });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("Closing time must be after opening time");
    expect((await site()).hours[3].closesAt).toBe("21:00");
  });

  it("needs each weekday once and no repeated holiday", async () => {
    expect((await admin.put("/timings", { hours: week.slice(1), holidays: [] })).status).toBe(400);
    const twice = [{ date: "2999-01-01" }, { date: "2999-01-01" }];
    expect((await admin.put("/timings", { hours: week, holidays: twice })).status).toBe(400);
  });
});

describe("photo upload", () => {
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);
  const send = (data: Buffer, type: string) =>
    request(app).post("/api/admin/uploads").set("Authorization", "Bearer t").set("Content-Type", type).send(data);

  it("stores an image under a new name, using its real type", async () => {
    const res = await send(png, "image/jpeg");
    expect(res.status).toBe(201);
    expect(uploads.at(-1)).toMatchObject({ type: "image/png" });
    expect(res.body.url).toMatch(/^https:\/\/files\.example\/[0-9a-f-]{36}\.png$/);
  });

  it("rejects a file that only claims to be an image", async () => {
    expect((await send(Buffer.from("<svg onload=alert(1)>"), "image/png")).status).toBe(400);
    expect((await send(png, "text/html")).status).toBe(400);
  });

  it("rejects a file over 5 MB", async () => {
    expect((await send(Buffer.alloc(5 * 1024 * 1024 + 1), "image/png")).status).toBe(413);
  });

  it("needs an admin session", async () => {
    const res = await request(app).post("/api/admin/uploads").set("Content-Type", "image/png").send(png);
    expect(res.status).toBe(401);
  });
});

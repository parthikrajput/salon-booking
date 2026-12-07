import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import * as schema from "../src/db/schema.js";
import { instantAt } from "../src/lib/slots.js";

const client = new PGlite({ extensions: { btree_gist } });
const db = drizzle(client, { schema });

let now = instantAt("2027-01-10", "12:00");
const app = createApp({
  feOrigin: "http://localhost:3000",
  verify: async () => ({ id: "1", email: "owner@example.com", role: "admin" }),
  db,
  now: () => now,
});
const admin = (method: "get" | "post" | "put", path: string) =>
  request(app)[method](`/api/admin${path}`).set("Authorization", "Bearer t");
const site = async () => (await request(app).get("/api/site")).body;

const offer = (change: object = {}) => ({
  titleEn: "Festival offer", titleGu: "", descriptionEn: "Colour and cut",
  startsOn: "2027-01-05", endsOn: "2027-01-15", ...change,
});

const content = (change: object = {}) => ({
  salonNameEn: "Royal Cuts", salonNameGu: "", bannerTitleEn: "Welcome", aboutEn: "Since 2010",
  phone: "+91 98765 43210", instagramUrl: "https://instagram.com/royalcuts", facebookUrl: "",
  gallery: [], ...change,
});

beforeAll(async () => {
  await migrate(db, { migrationsFolder: fileURLToPath(new URL("../drizzle", import.meta.url)) });
}, 60_000);
afterAll(() => client.close());
beforeEach(async () => {
  now = instantAt("2027-01-10", "12:00");
  await client.exec("delete from offers; delete from site_content; delete from gallery_images;");
});

describe("offers", () => {
  it("shows an offer only from its first to its last day", async () => {
    await admin("post", "/offers").send(offer()).expect(201);
    const shownOn = async (date: string) => {
      now = instantAt(date, "12:00");
      return (await site()).offers.length;
    };
    expect(await shownOn("2027-01-04")).toBe(0);
    expect(await shownOn("2027-01-05")).toBe(1);
    expect(await shownOn("2027-01-15")).toBe(1);
    expect(await shownOn("2027-01-16")).toBe(0);
    expect((await admin("get", "/offers")).body).toHaveLength(1);
  });

  it("hides a switched-off offer and keeps it in the admin list", async () => {
    const { body } = await admin("post", "/offers").send(offer()).expect(201);
    await admin("put", `/offers/${body.id}`).send(offer({ active: false })).expect(200);
    expect((await site()).offers).toEqual([]);
    expect((await admin("get", "/offers")).body).toMatchObject([{ active: false, titleGu: null }]);
  });

  it.each([
    [{ titleEn: "" }, "Title is required"],
    [{ endsOn: "2027-01-01" }, "The offer cannot end before it starts"],
    [{ imageUrl: "javascript:alert(1)" }, "Photo address is not valid"],
  ])("refuses %o", async (change, message) => {
    const res = await admin("post", "/offers").send(offer(change)).expect(400);
    expect(res.body.error).toBe(message);
  });
});

describe("website content and gallery", () => {
  it("is empty until the owner saves it", async () => {
    const data = await site();
    expect(data.gallery).toEqual([]);
    expect(data.content).toMatchObject({ salonNameEn: null, phone: null, bannerImageUrl: null });
  });

  it("saves text and links, leaving empty Gujarati for the English fallback", async () => {
    await admin("put", "/content").send(content({ aboutGu: "૨૦૧૦ થી" })).expect(200);
    expect((await site()).content).toMatchObject({
      salonNameEn: "Royal Cuts", salonNameGu: null, aboutGu: "૨૦૧૦ થી",
      phone: "+91 98765 43210", facebookUrl: null,
    });
  });

  it("keeps the gallery in the saved order and removes what is left out", async () => {
    const photo = (n: number) => ({ imageUrl: `https://img.example/${n}.jpg`, captionEn: `Photo ${n}`, captionGu: "" });
    await admin("put", "/content").send(content({ gallery: [photo(2), photo(1)] })).expect(200);
    expect((await site()).gallery.map((g: { captionEn: string }) => g.captionEn)).toEqual(["Photo 2", "Photo 1"]);
    await admin("put", "/content").send(content({ salonNameEn: "", gallery: [photo(1)] })).expect(200);
    const data = await site();
    expect(data.gallery).toHaveLength(1);
    expect(data.content.salonNameEn).toBeNull();
  });

  it.each([
    [{ instagramUrl: "javascript:alert(1)" }, "Links must start with https://"],
    [{ phone: "call me" }, "Enter a valid phone number"],
  ])("refuses %o and changes nothing", async (change, message) => {
    await admin("put", "/content").send(content()).expect(200);
    const res = await admin("put", "/content").send(content(change)).expect(400);
    expect(res.body.error).toBe(message);
    expect((await site()).content.salonNameEn).toBe("Royal Cuts");
  });

  it("does not wipe the gallery when it is missing from a request", async () => {
    await admin("put", "/content").send({ salonNameEn: "X" }).expect(400);
  });

  it("needs an admin session to change anything", async () => {
    await request(app).put("/api/admin/content").send(content()).expect(401);
    await request(app).post("/api/admin/offers").send(offer()).expect(401);
  });
});

import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app.js";
import type { VerifyToken } from "../src/lib/auth.js";

const verify: VerifyToken = async (token) => {
  if (token === "admin-token") return { id: "1", email: "owner@example.com", role: "admin" };
  if (token === "user-token") return { id: "2", email: "someone@example.com", role: undefined };
  if (token === "outage") throw new Error("Supabase unreachable");
  return null;
};
const app = createApp({ feOrigin: "http://localhost:3000", verify });
const me = (token?: string) => {
  const req = request(app).get("/api/admin/me");
  return token ? req.set("Authorization", `Bearer ${token}`) : req;
};

describe("admin access", () => {
  it("rejects a request without a session", async () => {
    expect((await me()).status).toBe(401);
  });

  it("rejects a bad token", async () => {
    expect((await me("wrong")).status).toBe(401);
  });

  it("rejects a signed-in user who is not an admin", async () => {
    expect((await me("user-token")).status).toBe(403);
  });

  it("allows an admin", async () => {
    const res = await me("admin-token");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ email: "owner@example.com" });
  });

  it("protects admin paths that do not exist", async () => {
    expect((await request(app).get("/api/admin/anything")).status).toBe(401);
  });

  it("stays closed when login is not set up", async () => {
    const closed = createApp({ feOrigin: "http://localhost:3000", verify: null });
    expect((await request(closed).get("/api/admin/me")).status).toBe(503);
  });

  it("does not leak error details", async () => {
    const res = await me("outage");
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: "Something went wrong" });
  });
});

describe("browser origin", () => {
  it("allows only the website", async () => {
    const own = await request(app).get("/api/health").set("Origin", "http://localhost:3000");
    expect(own.headers["access-control-allow-origin"]).toBe("http://localhost:3000");
    const other = await request(app).get("/api/health").set("Origin", "https://evil.example");
    expect(other.headers["access-control-allow-origin"]).toBeUndefined();
  });
});

describe("odd input", () => {
  it("refuses a zero character in an address", async () => {
    await request(app).get("/api/bookings/%00").expect(400);
  });

  it("keeps customer details out of the log when the database fails", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const failure = Object.assign(new Error("Failed query: insert\nparams: Meera,+919876543210"), {
      query: "insert into bookings values ($1, $2)", cause: new Error("connection lost"),
    });
    const broken = createApp({
      feOrigin: "http://localhost:3000",
      db: { select: () => { throw failure; } } as never,
    });
    await request(broken).get("/api/bookings/abc").expect(500);
    const written = log.mock.calls.flat().join(" ");
    expect(written).toContain("connection lost");
    expect(written).not.toContain("Meera");
    log.mockRestore();
  });
});

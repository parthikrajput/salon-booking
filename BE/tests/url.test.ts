import { describe, expect, it } from "vitest";
import { normalizeDatabaseUrl } from "../src/db/url.js";

const password = (value: string) => decodeURIComponent(new URL(normalizeDatabaseUrl(value)).password);
const host = "pooler.example.com:6543/postgres";

describe("database address", () => {
  it.each(["plain123", "a@b", "a@b#c?d/e", "50%off", "sp ace"])("reads the password %j", (secret) => {
    expect(password(`postgresql://postgres.abc:${secret}@${host}`)).toBe(secret);
    expect(new URL(normalizeDatabaseUrl(`postgresql://postgres.abc:${secret}@${host}`)).hostname)
      .toBe("pooler.example.com");
  });

  it("keeps a password that is already encoded", () => {
    expect(password(`postgresql://postgres.abc:a%40b@${host}`)).toBe("a@b");
  });

  it("removes the Prisma-only option", () => {
    expect(normalizeDatabaseUrl(`postgresql://u:p@${host}?pgbouncer=true`)).not.toContain("pgbouncer");
  });

  it("does not repeat the address in its error", () => {
    expect(() => normalizeDatabaseUrl("not-a-url-secret")).toThrow(/^The database address in BE\/\.env is not valid$/);
  });
});

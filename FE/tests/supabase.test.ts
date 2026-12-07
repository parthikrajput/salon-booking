import { afterEach, describe, expect, it, vi } from "vitest";

async function load(url: string) {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", url);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "sb_publishable_test");
  return (await import("../src/lib/supabase")).getSupabase;
}

afterEach(() => vi.unstubAllEnvs());

describe("Supabase settings", () => {
  it.each(["", "sb_publishable_abc", "postgresql://user@host/db", "abc.supabase.co", "https://"])(
    "turns login off instead of crashing for URL %j",
    async (url) => {
      expect((await load(url))()).toBeNull();
    },
  );

  it("creates a client for a web address", async () => {
    expect((await load("https://example.supabase.co"))()).not.toBeNull();
  });
});

import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { insertSampleData } from "../src/db/sample-data.js";
import * as schema from "../src/db/schema.js";

const client = new PGlite({ extensions: { btree_gist } });
const db = drizzle(client, { schema });
let staffIds: string[];
let counter = 0;

function book(staffId: string, from: string, to: string, extra: Partial<typeof schema.bookings.$inferInsert> = {}) {
  return db.insert(schema.bookings).values({
    token: `token-${++counter}`,
    staffId,
    customerName: "Test",
    phone: "+919876543210",
    startsAt: new Date(`2027-01-04T${from}:00+05:30`),
    endsAt: new Date(`2027-01-04T${to}:00+05:30`),
    ...extra,
  });
}

// Drizzle wraps database errors, so the constraint name is on the cause.
async function failedConstraint(query: PromiseLike<unknown>): Promise<string | undefined> {
  try {
    await query;
  } catch (error) {
    return (error as { cause?: { constraint?: string } }).cause?.constraint;
  }
  return "nothing failed";
}

beforeAll(async () => {
  await migrate(db, { migrationsFolder: fileURLToPath(new URL("../drizzle", import.meta.url)) });
  await insertSampleData(db);
  staffIds = (await db.select().from(schema.staff)).map((s) => s.id);
}, 60_000);

afterAll(() => client.close());

beforeEach(async () => {
  await db.delete(schema.bookings);
});

describe("double booking", () => {
  it("rejects an overlapping booking for the same staff member", async () => {
    await book(staffIds[0]!, "10:00", "11:00");
    expect(await failedConstraint(book(staffIds[0]!, "10:30", "11:30"))).toBe("bookings_no_overlap");
  });

  it("allows the next slot and another staff member at the same time", async () => {
    await book(staffIds[0]!, "10:00", "11:00");
    await book(staffIds[0]!, "11:00", "11:30");
    await book(staffIds[1]!, "10:00", "11:00");
    expect(await db.select().from(schema.bookings)).toHaveLength(3);
  });

  it.each(["cancelled", "no_show"] as const)("frees the slot of a %s booking", async (status) => {
    await book(staffIds[0]!, "10:00", "11:00", { status });
    await book(staffIds[0]!, "10:00", "11:00");
    expect(await db.select().from(schema.bookings)).toHaveLength(2);
  });
});

describe("data checks", () => {
  it("rejects a phone number that is not in international format", async () => {
    expect(await failedConstraint(book(staffIds[0]!, "10:00", "11:00", { phone: "98765 43210" })))
      .toBe("bookings_phone_check");
  });

  it("does not add sample data twice", async () => {
    expect(await insertSampleData(db)).toBe(false);
  });
});

describe("row level security", () => {
  it("is enabled on every table", async () => {
    const result = await client.query<{ relname: string; relrowsecurity: boolean }>(
      "select relname, relrowsecurity from pg_class where relkind = 'r' and relnamespace = 'public'::regnamespace",
    );
    expect(result.rows).toHaveLength(13);
    expect(result.rows.filter((r) => !r.relrowsecurity)).toEqual([]);
  });

  it("shows no rows to a public role, even with table access", async () => {
    await book(staffIds[0]!, "10:00", "11:00");
    await client.exec("create role anon; grant usage on schema public to anon; grant select on all tables in schema public to anon;");
    await client.exec("set role anon");
    try {
      expect((await client.query("select * from bookings")).rows).toEqual([]);
      expect((await client.query("select * from services")).rows).toEqual([]);
    } finally {
      await client.exec("reset role");
    }
  });
});

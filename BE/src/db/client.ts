import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { required } from "../lib/env.js";
import * as schema from "./schema.js";
import { normalizeDatabaseUrl } from "./url.js";

export function connect(address = required("DATABASE_URL")) {
  // prepare: false is required by Supabase's transaction pooler.
  const sql = postgres(normalizeDatabaseUrl(address), { prepare: false, max: 5 });
  return { db: drizzle(sql, { schema }), close: () => sql.end() };
}

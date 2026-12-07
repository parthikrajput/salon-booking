import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import type * as schema from "./schema.js";

// Works with the real Postgres driver and the in-process one used by tests.
export type Database = PgDatabase<PgQueryResultHKT, typeof schema>;

import { fileURLToPath } from "node:url";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { env } from "../lib/env.js";
import { connect } from "./client.js";

// Migrations use the direct (session) connection when one is given.
const { db, close } = connect(env.DIRECT_URL ?? env.DATABASE_URL);
await migrate(db, { migrationsFolder: fileURLToPath(new URL("../../drizzle", import.meta.url)) });
await close();
console.log("Database is up to date.");

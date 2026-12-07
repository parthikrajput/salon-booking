import { createInterface } from "node:readline/promises";
import { createClient } from "@supabase/supabase-js";
import { required } from "../src/lib/env.js";

const client = createClient(required("SUPABASE_URL"), required("SUPABASE_SERVICE_ROLE_KEY"), {
  auth: { persistSession: false, autoRefreshToken: false },
});

const input = createInterface({ input: process.stdin, output: process.stdout });
const email = (await input.question("Admin email: ")).trim();
const password = await input.question("Password (at least 10 characters, shown as you type): ");
input.close();

if (password.length < 10) {
  console.error("Password is too short.");
  process.exit(1);
}

const { error } = await client.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
  app_metadata: { role: "admin" },
});

if (error) {
  console.error(`Could not create the admin: ${error.message}`);
  process.exit(1);
}
console.log(`Admin created: ${email}`);

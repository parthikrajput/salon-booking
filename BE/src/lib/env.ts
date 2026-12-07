import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { normalizePhone } from "./phone.js";

const envFile = fileURLToPath(new URL("../../.env", import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

const blankToUndefined = (value: unknown) => (value === "" ? undefined : value);

const schema = z.object({
  PORT: z.preprocess(blankToUndefined, z.coerce.number().int().positive().default(4000)),
  FE_ORIGIN: z.preprocess(blankToUndefined, z.url().default("http://localhost:3000")),
  TRUST_PROXY: z.preprocess(blankToUndefined, z.coerce.number().int().min(0).default(0)),
  DATABASE_URL: z.preprocess(blankToUndefined, z.string().optional()),
  DIRECT_URL: z.preprocess(blankToUndefined, z.string().optional()),
  SUPABASE_URL: z.preprocess(
    blankToUndefined,
    z.url({ protocol: /^https?$/, error: "must be your https://….supabase.co address" })
      // Only the origin: a copied "/rest/v1/" ending would break login.
      .transform((value) => new URL(value).origin)
      .optional(),
  ),
  SUPABASE_SERVICE_ROLE_KEY: z.preprocess(blankToUndefined, z.string().optional()),
  WHATSAPP_TOKEN: z.preprocess(blankToUndefined, z.string().optional()),
  WHATSAPP_PHONE_NUMBER_ID: z.preprocess(
    blankToUndefined,
    z.string().regex(/^\d+$/, "must be the number ID (digits only), not the phone number").optional(),
  ),
  WHATSAPP_API_VERSION: z.preprocess(
    blankToUndefined,
    z.string().regex(/^v\d+\.\d+$/, "must look like v25.0").default("v25.0"),
  ),
  OWNER_WHATSAPP: z.preprocess(
    blankToUndefined,
    z.string()
      .refine((value) => normalizePhone(value) !== null, "must be a valid mobile number")
      .transform((value) => normalizePhone(value)!)
      .optional(),
  ),
});

const result = schema.safeParse(process.env);
if (!result.success) {
  // Names and reasons only: values may be secrets.
  const problems = result.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`).join("\n");
  console.error(`Check BE/.env:\n${problems}`);
  process.exit(1);
}

export const env = result.data;

export function required(name: "DATABASE_URL" | "SUPABASE_URL" | "SUPABASE_SERVICE_ROLE_KEY"): string {
  const value = env[name];
  if (!value) throw new Error(`${name} is not set. Add it to BE/.env`);
  return value;
}

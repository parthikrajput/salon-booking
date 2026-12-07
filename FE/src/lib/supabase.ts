import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

let client: SupabaseClient | null = null;

export function isWebUrl(value: string): boolean {
  return /^https?:\/\//i.test(value) && URL.canParse(value);
}

// Used only for admin login. All data comes from the backend API.
export function getSupabase(): SupabaseClient | null {
  if (!url || !key || !isWebUrl(url)) return null;
  // Only the origin: a copied "/rest/v1/" ending would break login.
  client ??= createClient(new URL(url).origin, key);
  return client;
}

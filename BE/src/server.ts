import { createApp } from "./app.js";
import { connect } from "./db/client.js";
import { supabaseVerifier } from "./lib/auth.js";
import { env } from "./lib/env.js";
import { supabaseImageStorage } from "./lib/images.js";
import { startMessageJob } from "./lib/reminders.js";
import { cloudSender, logSender } from "./lib/whatsapp.js";

const { SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key } = env;
const verify = url && key ? supabaseVerifier(url, key) : null;
const storage = url && key ? supabaseImageStorage(url, key) : null;
const db = env.DATABASE_URL ? connect().db : null;

if (!verify) console.warn("Supabase keys are missing: admin login is disabled. See BE/.env.example");
if (!db) console.warn("DATABASE_URL is missing: salon data is not available. See BE/.env.example");

const siteUrl = new URL(env.FE_ORIGIN).origin;
const { WHATSAPP_TOKEN: token, WHATSAPP_PHONE_NUMBER_ID: phoneNumberId } = env;
const send = token && phoneNumberId
  ? cloudSender({ token, phoneNumberId, apiVersion: env.WHATSAPP_API_VERSION })
  : logSender;

if (send === logSender) console.warn("WhatsApp keys are missing: messages are only written here. See BE/WHATSAPP.md");
if (!env.OWNER_WHATSAPP) console.warn("OWNER_WHATSAPP is missing: the owner gets no booking alerts");
if (db) startMessageJob({ db, send, ownerPhone: env.OWNER_WHATSAPP ?? null, siteUrl });

createApp({ feOrigin: siteUrl, verify, db, storage, trustProxy: env.TRUST_PROXY }).listen(env.PORT, () => {
  console.log(`API running on http://localhost:${env.PORT}`);
});

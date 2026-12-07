// WhatsApp Business Cloud API (Meta). Outside a chat the customer started, only
// approved templates can be sent, so every message is a template with numbered values.
// The wording here must match the templates approved by Meta: see BE/WHATSAPP.md.

export type MessageKind =
  | "confirmation" | "reminder_2h" | "reminder_30m" | "cancellation" | "owner_new" | "owner_cancel";
export type Language = "en" | "gu";

export const TEMPLATES: Record<MessageKind, { name: string; en: string; gu?: string }> = {
  confirmation: {
    name: "booking_confirmation",
    en: "Hello {{1}}, your appointment is booked.\nServices: {{2}}\nStaff: {{3}}\nTime: {{4}}\nView or cancel here: {{5}}\nThank you.",
    gu: "નમસ્તે {{1}}, તમારી અપોઇન્ટમેન્ટ બુક થઈ ગઈ છે.\nસેવાઓ: {{2}}\nસ્ટાફ: {{3}}\nસમય: {{4}}\nજોવા કે રદ કરવા: {{5}}\nઆભાર.",
  },
  reminder_2h: {
    name: "reminder_2_hours",
    en: "Hello {{1}}, your appointment is in about 2 hours.\nServices: {{2}}\nStaff: {{3}}\nTime: {{4}}\nSee you soon.",
    gu: "નમસ્તે {{1}}, તમારી અપોઇન્ટમેન્ટ લગભગ 2 કલાક પછી છે.\nસેવાઓ: {{2}}\nસ્ટાફ: {{3}}\nસમય: {{4}}\nજલ્દી મળીએ.",
  },
  reminder_30m: {
    name: "reminder_30_minutes",
    en: "Hello {{1}}, your appointment is in about 30 minutes.\nServices: {{2}}\nStaff: {{3}}\nTime: {{4}}\nSee you soon.",
    gu: "નમસ્તે {{1}}, તમારી અપોઇન્ટમેન્ટ લગભગ 30 મિનિટ પછી છે.\nસેવાઓ: {{2}}\nસ્ટાફ: {{3}}\nસમય: {{4}}\nજલ્દી મળીએ.",
  },
  cancellation: {
    name: "booking_cancelled",
    en: "Hello {{1}}, your appointment on {{2}} has been cancelled. You can book again at any time.",
    gu: "નમસ્તે {{1}}, {{2}} ની તમારી અપોઇન્ટમેન્ટ રદ કરવામાં આવી છે. તમે ગમે ત્યારે ફરી બુક કરી શકો છો.",
  },
  owner_new: {
    name: "owner_new_booking",
    en: "New booking.\nCustomer: {{1}} ({{2}})\nServices: {{3}}\nStaff: {{4}}\nTime: {{5}}\nSee the admin panel for details.",
  },
  owner_cancel: {
    name: "owner_booking_cancelled",
    en: "Booking cancelled.\nCustomer: {{1}} ({{2}})\nServices: {{3}}\nStaff: {{4}}\nTime: {{5}}\nSee the admin panel for details.",
  },
};

export type OutgoingMessage = {
  to: string;
  template: string;
  language: Language;
  params: string[];
  // The finished wording, for the log.
  text: string;
};

export type Sender = (message: OutgoingMessage) => Promise<void>;

export type MessageDetails = {
  customerName: string;
  phone: string;
  startsAt: Date;
  services: { nameEn: string; nameGu: string | null }[];
  staff: { nameEn: string; nameGu: string | null };
  link: string;
};

const when = (language: Language, at: Date) =>
  new Intl.DateTimeFormat(language === "gu" ? "gu-IN" : "en-IN", {
    timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short",
    hour: "numeric", minute: "2-digit", hour12: true,
  }).format(at);

// Meta rejects line breaks and long runs of spaces inside a value.
const oneLine = (value: string) => value.replace(/\s+/g, " ").trim();

// Anyone can type a name and any number, so a name must not arrive as a tappable link.
const safeName = (name: string) => oneLine(name.replace(/\//g, " ").replace(/\.(?=\p{L})/gu, ". "));

export function buildMessage(
  kind: MessageKind,
  to: string,
  chosen: Language,
  details: MessageDetails,
): OutgoingMessage {
  const template = TEMPLATES[kind];
  const language: Language = template[chosen] ? chosen : "en";
  const pick = (row: { nameEn: string; nameGu: string | null }) => (language === "gu" && row.nameGu) || row.nameEn;

  const name = safeName(details.customerName);
  const services = details.services.map(pick).join(", ");
  const staff = pick(details.staff);
  const time = when(language, details.startsAt);
  const values: Record<MessageKind, string[]> = {
    confirmation: [name, services, staff, time, details.link],
    reminder_2h: [name, services, staff, time],
    reminder_30m: [name, services, staff, time],
    cancellation: [name, time],
    owner_new: [name, details.phone, services, staff, time],
    owner_cancel: [name, details.phone, services, staff, time],
  };
  const params = values[kind].map(oneLine);
  const text = template[language]!.replace(/\{\{(\d)\}\}/g, (_, n) => params[Number(n) - 1]!);
  return { to, template: template.name, language, params, text };
}

export function cloudSender(
  config: { token: string; phoneNumberId: string; apiVersion: string },
  request: typeof fetch = fetch,
): Sender {
  const url = `https://graph.facebook.com/${config.apiVersion}/${config.phoneNumberId}/messages`;
  return async (message) => {
    const res = await request(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${config.token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: message.to.replace(/^\+/, ""),
        type: "template",
        template: {
          name: message.template,
          language: { code: message.language },
          components: [{ type: "body", parameters: message.params.map((text) => ({ type: "text", text })) }],
        },
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as { error?: { message?: string; code?: number } } | null;
      throw new Error(`WhatsApp ${res.status}: ${body?.error?.message ?? "request refused"} (code ${body?.error?.code ?? "?"})`);
    }
  };
}

// Used while there are no WhatsApp keys: nothing leaves this computer.
export const logSender: Sender = async (message) => {
  const to = message.to.slice(0, 3) + "******" + message.to.slice(-4);
  console.log(`[WhatsApp not connected] ${message.template} to ${to}:\n${message.text}\n`);
};

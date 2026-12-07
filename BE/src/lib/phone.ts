// Returns the number in international format (+91 by default), or null if it is not a phone number.
export function normalizePhone(raw: string): string | null {
  let value = raw.replace(/[\s\-().]/g, "");
  if (value.startsWith("00")) value = `+${value.slice(2)}`;

  if (!value.startsWith("+")) {
    if (/^0[6-9]\d{9}$/.test(value)) value = value.slice(1);
    if (/^[6-9]\d{9}$/.test(value)) value = `+91${value}`;
    else if (/^91[6-9]\d{9}$/.test(value)) value = `+${value}`;
    else return null;
  }

  if (value.startsWith("+91")) return /^\+91[6-9]\d{9}$/.test(value) ? value : null;
  return /^\+[1-9]\d{7,14}$/.test(value) ? value : null;
}

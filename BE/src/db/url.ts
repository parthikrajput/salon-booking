// Accepts the connection string as copied from Supabase, even when the password
// was typed in with characters like @ or # that a URL needs encoded.
export function normalizeDatabaseUrl(raw: string): string {
  const parts = /^(postgres(?:ql)?:\/\/)([^:@/]+):(.*)@([^@]+)$/.exec(raw.trim());
  let text = raw.trim();
  if (parts) {
    const [, scheme, user, password = "", rest] = parts;
    const needsEncoding = /[@/?#[\] ]|%(?![0-9a-f]{2})/i.test(password);
    text = `${scheme}${user}:${needsEncoding ? encodeURIComponent(password) : password}@${rest}`;
  }
  // The original error would contain the password, so it is not passed on.
  if (!URL.canParse(text)) throw new Error("The database address in BE/.env is not valid");
  const url = new URL(text);
  // A Prisma-only option that Postgres itself rejects.
  url.searchParams.delete("pgbouncer");
  return url.toString();
}

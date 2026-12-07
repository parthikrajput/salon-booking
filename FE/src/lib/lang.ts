import { cookies } from "next/headers";
import { dictionaries, LANG_COOKIE, toLang } from "./i18n";

export async function getDictionary() {
  const lang = toLang((await cookies()).get(LANG_COOKIE)?.value);
  return { lang, t: dictionaries[lang] };
}

"use client";

import { useRouter } from "next/navigation";
import { LANG_COOKIE, type Lang } from "@/lib/i18n";

export function LanguageSwitch({ lang, label }: { lang: Lang; label: string }) {
  const router = useRouter();
  const next: Lang = lang === "en" ? "gu" : "en";

  function change() {
    document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={change}
      aria-label={label}
      lang={next}
      className="min-h-11 rounded-control border border-brass/60 px-3 text-sm text-ivory hover:bg-ivory/10"
    >
      {next === "gu" ? "ગુજરાતી" : "English"}
    </button>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { useLocale } from "@/i18n/client";
import { Locale, LOCALE_COOKIE } from "@/i18n/locale";

const ONE_YEAR = 60 * 60 * 24 * 365;

/** The language to change to, named in that language: it is for those who cannot read this one. */
const OTHER = {
  en: { locale: "vi", name: "Tiếng Việt" },
  vi: { locale: "en", name: "English" },
} as const satisfies Record<Locale, { locale: Locale; name: string }>;

export function LanguageSwitch() {
  const router = useRouter();
  const other = OTHER[useLocale()];
  const [pending, startTransition] = useTransition();

  const change = () => {
    document.cookie = `${LOCALE_COOKIE}=${other.locale}; path=/; max-age=${ONE_YEAR}; samesite=lax`;
    // The server sends the texts again. The page stays, with what is typed in it.
    startTransition(() => router.refresh());
  };

  return (
    <button
      type="button"
      lang={other.locale}
      title={other.name}
      aria-label={`${other.locale.toUpperCase()} – ${other.name}`}
      aria-busy={pending}
      className="button size-10 p-0! text-sm"
      onClick={change}
    >
      {other.locale.toUpperCase()}
    </button>
  );
}

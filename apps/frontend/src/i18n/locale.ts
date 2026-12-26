/** The languages of the interface. */
export const LOCALES = ["en", "vi"] as const;
export type Locale = (typeof LOCALES)[number];

/** Keeps the language chosen by the visitor. */
export const LOCALE_COOKIE = "locale";

export function isLocale(value: unknown): value is Locale {
  return (LOCALES as readonly unknown[]).includes(value);
}

/**
 * The language to show: the chosen one, else the first language of the browser that we have.
 * A visitor who asks for neither gets English. Without any preference it is Vietnamese,
 * as the shops and the prices are.
 */
export function detectLocale(cookie?: string | null, acceptLanguage?: string | null): Locale {
  if (isLocale(cookie)) return cookie;

  const wanted = (acceptLanguage ?? "")
    .split(",")
    .map((entry) => {
      const [tag, ...params] = entry.split(";").map((part) => part.trim().toLowerCase());
      const q = params.find((param) => param.startsWith("q="));
      return { language: tag.split("-")[0], quality: q ? Number(q.slice(2)) : 1 };
    })
    // "*" is any language, so not a preference.
    .filter(({ language, quality }) => language && language !== "*" && quality > 0)
    // The sort keeps the order of the equal ones.
    .sort((a, b) => b.quality - a.quality);

  if (wanted.length === 0) return "vi";
  return wanted.map(({ language }) => language).find(isLocale) ?? "en";
}

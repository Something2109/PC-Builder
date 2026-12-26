import type { Locale } from "./locale";

/** The names of the products and of their specifications, given by their English one. */
export interface Labels {
  /** As a title. One without a translation stays in English, as many technical terms do. */
  (english: string): string;
  /** Inside of a sentence: "Chọn nguồn", where the title is "Nguồn". */
  inline(english: string): string;
  /** Several of them, inside of a sentence. */
  plural(english: string): string;
}

export function createLabels(translations: Readonly<Record<string, string>>, locale: Locale) {
  const label = (english: string) =>
    Object.hasOwn(translations, english) ? translations[english] : english;

  // Not for an acronym, as "CPU".
  const inline = (english: string) =>
    locale === "en"
      ? english
      : label(english).replace(/^\p{Lu}(?=\p{Ll})/u, (first) => first.toLocaleLowerCase(locale));

  const plural = (english: string) => (locale === "en" ? `${english}s` : inline(english));

  return Object.assign(label, { inline, plural }) as Labels;
}

import type { Locale } from "./locale";

import { fill } from "./translate";

/** Give a message of the backend, or of a schema shared with it, in the language of the visitor. */
export type AnswerTranslator = (english: string) => string;

/**
 * The backend only answers in English. What a visitor can meet is translated by its text,
 * with `{n}` for its number. The others stay in English.
 */
export function createAnswers(
  translations: Readonly<Record<string, string>>,
  locale: Locale
): AnswerTranslator {
  return (english) => {
    const key = english.replace(/\d+/, "{n}");
    return Object.hasOwn(translations, key)
      ? fill(translations[key], locale, { n: /\d+/.exec(english)?.[0] })
      : english;
  };
}

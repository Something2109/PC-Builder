import type { Locale } from "../locale";
import type { TextsOf } from "../translate";

import en from "./en";
import vi from "./vi";

/** The English texts, which are the source of the others. */
export type Texts = typeof en;
export type Messages = Readonly<{ [Name in keyof Texts]: TextsOf<Texts[Name]> }>;

/** Only read by the server components, so they are not sent to the browser. */
type ServerName = "home";
export type ClientTexts = Omit<Texts, ServerName>;
export type ClientMessages = Omit<Messages, ServerName>;

const messages: Readonly<Record<Locale, Messages>> = { en, vi };

export function messagesOf(locale: Locale): Messages {
  return messages[locale];
}

/** The texts to give to the browser. */
export function clientMessagesOf(locale: Locale): ClientMessages {
  const { home: _home, ...rest } = messages[locale];
  return rest;
}

import type { Locale } from "../locale";
import type { TextsOf } from "../translate";

import en from "./en";
import vi from "./vi";

/** Not texts of the interface: keyed by the English text, or the code, of something shared. */
type SharedName = "answers" | "issue" | "labels";
type SharedMessages = Pick<typeof en, SharedName>;

/** The English texts, which are the source of the others. */
export type Texts = Omit<typeof en, SharedName>;
export type Messages = Readonly<{ [Name in keyof Texts]: TextsOf<Texts[Name]> }> & SharedMessages;

/** Only read by the server components, so they are not sent to the browser. */
type ServerName = "brand" | "catalog" | "home" | "shop";
export type ClientTexts = Omit<Texts, ServerName>;
export type ClientMessages = Readonly<{
  [Name in keyof ClientTexts]: TextsOf<ClientTexts[Name]>;
}> &
  SharedMessages;

const messages: Readonly<Record<Locale, Messages>> = { en, vi };

export function messagesOf(locale: Locale): Messages {
  return messages[locale];
}

/** The texts to give to the browser. */
export function clientMessagesOf(locale: Locale): ClientMessages {
  const { brand: _brand, catalog: _catalog, home: _home, shop: _shop, ...rest } = messages[locale];
  return rest;
}

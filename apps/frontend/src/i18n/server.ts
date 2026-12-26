import { cookies, headers } from "next/headers";

import { createLabels } from "./labels";
import { detectLocale, LOCALE_COOKIE } from "./locale";
import { messagesOf, Texts } from "./messages";
import { createTranslator, Translator } from "./translate";

/** The language of the request. */
export async function getLocale() {
  const [cookie, header] = await Promise.all([cookies(), headers()]);
  return detectLocale(cookie.get(LOCALE_COOKIE)?.value, header.get("accept-language"));
}

/** The texts of a feature, in a server component. */
export async function getT<Name extends keyof Texts>(name: Name): Promise<Translator<Texts[Name]>> {
  const locale = await getLocale();
  return createTranslator<Texts[Name]>(messagesOf(locale)[name], locale);
}

/** The names of the products and of the specifications, in a server component. */
export async function getLabels() {
  const locale = await getLocale();
  return createLabels(messagesOf(locale).labels, locale);
}

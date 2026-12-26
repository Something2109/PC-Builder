"use client";

import type { Locale } from "./locale";
import type { ClientMessages, ClientTexts } from "./messages";

import { createContext, ReactNode, useContext, useMemo } from "react";

import { createTranslator, Translator } from "./translate";

type I18n = Readonly<{ locale: Locale; messages: ClientMessages }>;

const I18nContext = createContext<I18n | null>(null);

let fallback: I18n | null = null;

/** The language outside of a provider. For the tests, which draw components alone. */
export function setFallbackI18n(i18n: I18n) {
  fallback = i18n;
}

/** Gives the texts of one language to the browser, so the other one is never sent. */
export function I18nProvider({
  locale,
  messages,
  children,
}: Readonly<I18n & { children: ReactNode }>) {
  const value = useMemo(() => ({ locale, messages }), [locale, messages]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

function useI18n(): I18n {
  const i18n = useContext(I18nContext) ?? fallback;
  if (!i18n) throw new Error("The texts must be read inside of an I18nProvider");
  return i18n;
}

export function useLocale(): Locale {
  return useI18n().locale;
}

/** The texts of a feature, in a client component. */
export function useT<Name extends keyof ClientTexts>(name: Name): Translator<ClientTexts[Name]> {
  const { locale, messages } = useI18n();

  return useMemo(
    () => createTranslator<ClientTexts[Name]>(messages[name], locale),
    [messages, name, locale]
  );
}

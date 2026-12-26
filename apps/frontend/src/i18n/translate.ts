import type { Locale } from "./locale";

import { createElement, Fragment, ReactNode } from "react";

/** Two forms of a text, chosen by its `count` parameter. */
export type Plural = Readonly<{ one: string; other: string }>;
/** A text, with its parameters in braces: "Remove {name}". */
export type Text = string | Plural;

/** The texts of another language: the same keys as the English ones. */
export type TextsOf<Texts> = Readonly<{ [Key in keyof Texts]: Text }>;

type NamesIn<T extends string> = T extends `${string}{${infer Name}}${infer Rest}`
  ? Name | NamesIn<Rest>
  : never;
type ParamNames<T> = T extends string
  ? NamesIn<T>
  : T extends Plural
    ? "count" | NamesIn<T["one"] | T["other"]>
    : never;

type Args<T, Value> = [ParamNames<T>] extends [never]
  ? []
  : [params: Readonly<Record<ParamNames<T>, Value>>];

export interface Translator<Texts> {
  /** A text of the interface. The numbers are written as in its language. */
  <Key extends keyof Texts>(key: Key, ...args: Args<Texts[Key], string | number>): string;
  /** The same with elements for parameters, as a name in bold. */
  rich<Key extends keyof Texts>(key: Key, ...args: Args<Texts[Key], ReactNode>): ReactNode;
}

function formOf(text: Text, params?: Readonly<Record<string, unknown>>) {
  if (typeof text === "string") return text;
  return params?.count === 1 ? text.one : text.other;
}

/** Fill the parameters of a text. One without a value stays as it is written. */
export function fill(text: Text, locale: Locale, params?: Readonly<Record<string, unknown>>) {
  return formOf(text, params).replace(/\{(\w+)\}/g, (written, name: string) => {
    const value = params?.[name];
    if (typeof value === "number") return value.toLocaleString(locale);
    return value === undefined ? written : String(value);
  });
}

export function createTranslator<Texts>(
  texts: { readonly [Key in keyof Texts]: Text },
  locale: Locale
): Translator<Texts> {
  const translate = (key: keyof Texts, params?: Readonly<Record<string, unknown>>) =>
    fill(texts[key], locale, params);

  const rich = (key: keyof Texts, params: Readonly<Record<string, ReactNode>> = {}) =>
    formOf(texts[key], params)
      .split(/(\{\w+\})/)
      .map((part, index) => {
        const value = part.startsWith("{") ? (params[part.slice(1, -1)] ?? part) : part;
        return createElement(
          Fragment,
          { key: index },
          typeof value === "number" ? value.toLocaleString(locale) : value
        );
      });

  return Object.assign(translate, { rich }) as Translator<Texts>;
}

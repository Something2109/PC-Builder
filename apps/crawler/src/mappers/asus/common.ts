import { Products } from "@pc-builder/shared/part";

import { RecordReader } from "../core/reader";
import { LineRule, productLine } from "../core/series";
import { MapContext, PartDraft } from "../core/types";
import { hasNumberedNotes, Split, splitItems } from "./split";

const ROG_LINES: Record<string, string> = {
  strix: "Strix",
  maximus: "Maximus",
  crosshair: "Crosshair",
  rampage: "Rampage",
  zenith: "Zenith",
  ryujin: "Ryujin",
  ryuo: "Ryuo",
  thor: "Thor",
  loki: "Loki",
  hyperion: "Hyperion",
  astral: "Astral",
  matrix: "Matrix",
};

const COMMON_LINES: readonly LineRule[] = [
  [
    /\bROG[\s-]+(Strix|Maximus|Crosshair|Rampage|Zenith|Ryujin|Ryuo|Thor|Loki|Hyperion|Astral|Matrix)\b/i,
    ([, line]) => `ROG ${ROG_LINES[line.toLowerCase()]}`,
  ],
  [/\bROG\b/i, "ROG"],
  [/\bTUF3?\b/i, "TUF Gaming"],
  [/\bProArt\b/i, "ProArt"],
  [/\bPRIME\b/i, "Prime"],
  [/\bDUAL\b/i, "Dual"],
  [/\bPhoenix\b/i, "Phoenix"],
  [/\bKO\b/i, "KO"],
  [/\bPro\s+WS\b/i, "Pro WS"],
  [/\bAYW\b/i, "AYW"],
];

const GRAPHIC_CARD_LINES: readonly LineRule[] = [
  ...COMMON_LINES,
  [/^PH[-\s]/i, "Phoenix"],
  [/\bTurbo\b/i, "Turbo"],
];

const MAIN_LINES: readonly LineRule[] = [
  ...COMMON_LINES,
  [/^Pro\s+/i, "Pro"],
  [/^EX[-\s]/i, "Expedition"],
];

/** The broad product line of an ASUS model name. */
export function asusSeries(name: string, product?: Products): string | undefined {
  if (product === Products.GRAPHIC_CARD) return productLine(name, GRAPHIC_CARD_LINES);
  if (product === Products.MAIN) return productLine(name, MAIN_LINES);
  return productLine(name, COMMON_LINES);
}

/** Drop the trademarks (`HDMITM` too) and use plain parentheses. */
export function tidy(text = ""): string {
  return text
    .replace(/[®™\uFE0F]/g, "")
    .replace(/(HDMI|Type-?C|Core|Ryzen|FlashBack|RTX)TM/gi, "$1")
    .replace(/（/g, "(")
    .replace(/）/g, ")")
    .replace(/Chasis/g, "Chassis")
    .replace(/\s+/g, " ")
    .trim();
}

/** The fields every page has. */
export function basics(
  record: RecordReader,
  product?: Products
): PartDraft & { name: string; code_name: string } {
  const name = tidy(record.text("Model"));
  if (!name) throw new Error("the record has no model");
  return {
    name,
    code_name: name,
    series: asusSeries(name, product),
    url: record.text("url"),
    image_url: record.text("img"),
  };
}

const signature = ({ items }: Split) =>
  items.map(({ count, text }) => `${count} ${text.slice(0, 12)}`).join();

/** Some pages hold the whole list twice: keep the first copy. */
export function unrepeated(text: string, numbered = false): string {
  if (text.length < 100) return text;
  const start = text.replace(/\s/g, "").slice(0, 24);
  const pattern = new RegExp(
    [...start].map((char) => char.replace(/\W/, "\\$&")).join("\\s*"),
    "g"
  );
  for (const { index } of text.matchAll(pattern)) {
    if (index < text.length * 0.4 || index > text.length * 0.6) continue;
    const items = signature(splitItems(text.slice(0, index), numbered));
    if (items && items === signature(splitItems(text.slice(index), numbered))) {
      return text.slice(0, index);
    }
  }
  return text;
}

/** Split a list of the page, and report the counts that cannot be told from the previous word. */
export function readItems(
  record: RecordReader,
  text: string | undefined,
  field: string,
  context: MapContext
): Split {
  const numbered = hasNumberedNotes(record.text("Note"));
  const split = splitItems(unrepeated(tidy(text), numbered), numbered);
  split.ambiguous.forEach((value) => context.issue(field, "ambiguous count", value));
  return split;
}

/** Report the value of a cell that nothing could be read from. */
export function parsed<T>(
  value: T | undefined,
  text: string | undefined,
  field: string,
  context: MapContext,
  reason = "no matching value"
): T | undefined {
  if (value === undefined && text) context.issue(field, reason, text);
  return value;
}

/** The later crawls wrap each record: `{ type, product, request, page, result }`. */
export const unwrapped = (content: unknown) =>
  (content as { result: Record<string, unknown> }[]).map(({ result }) => result);

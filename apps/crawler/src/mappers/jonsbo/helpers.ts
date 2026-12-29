import { RecordReader } from "../core/reader";
import { LineRule, productLine } from "../core/series";
import { MapContext } from "../core/types";
import { coolerSockets, numbers } from "../core/values";

const LINES: readonly LineRule[] = [
  [/\bSHADOW\b/i, "SHADOW"],
  [/\bJELLYFISH\b/i, "JELLYFISH"],
  [/\bPISA\b/i, "PISA"],
  [/\bEclipse\b/i, "Eclipse"],
  [
    /^([A-Za-z]+)[-\s]?\d/,
    ([, letters]) => {
      const upper = letters.toUpperCase();
      return upper.length === 1 ? `${upper} Series` : upper;
    },
  ],
];

/** The broad product line of a Jonsbo model name. */
export const jonsboSeries = (model: string) => productLine(model, LINES);

/** The value of the first key that matches, with plain signs in place of the full-width ones. */
export function read(record: RecordReader, key: RegExp): string | undefined {
  return record
    .match(key)[0]
    ?.text.normalize("NFKC")
    .replace(/×/g, "*")
    .replace(/[“”″〞]/g, '"');
}

/** The typing errors in the names of the website. */
const TYPOS: [RegExp, string][] = [
  [/\bWhtie\b/, "White"],
  [/\bBalck\b/, "Black"],
];

export const modelName = (text = "") =>
  TYPOS.reduce((name, [typo, word]) => name.replace(typo, word), text);

/** The website has no part numbers: the model with its color is the only name of a product. */
export const names = (model: string) => ({
  name: `Jonsbo ${model}`,
  code_name: model,
  series: jonsboSeries(model),
});

export const links = (record: RecordReader) => ({
  url: record.text("url"),
  image_url: record.text("img"),
});

/** The packing, and what has no column. */
export function ignoreCommon(record: RecordReader) {
  record.ignore(
    /^(?:Specification Model|Mode)\b/,
    /^(?:Single|Whole|Master) box/i,
    /weight$/i,
    /^Colou?r$/i,
    /^MOQ$/
  );
}

/** The highest number of `700rpm~2400 rpm(±10%)`, `(1.30-9.11) CFM` or `600-1500(±100) RPM`. */
export function highest(text?: string): number | undefined {
  const values = numbers(text?.replace(/±\s*\d+\s*%?/g, "").replace(/mm\s*H2[O0]/gi, ""));
  return values.length > 0 ? Math.max(...values) : undefined;
}

/** The three sides of `205mm (W) * 392mm(H) *440mm(D)` with their letters, or in order without. */
export function sides(text?: string): { value: number; letter?: string }[] {
  const side = String.raw`(\d+(?:\.\d+)?)\s*(?:mm)?\s*(?:\(([WHDL])\))?`;
  const match = text?.match(new RegExp([side, side, side].join(String.raw`\s*[*x]\s*`), "i"));
  if (!match) return [];
  return [1, 3, 5].map((i) => ({ value: Number(match[i]), letter: match[i + 1]?.toUpperCase() }));
}

/** The sockets, with the shorthands `17XX`, which is only LGA1700, and `AM3(+)`. */
export function sockets(text: string | undefined, context: MapContext) {
  for (const name of text?.match(/\b(?:754|939)\b/g) ?? []) {
    context.issue("cpu_block_socket", "no matching socket", name);
  }
  const plain = text?.replace(/17XX/gi, "1700").replace(/\b([AF]M\d)\(\+\)/g, "$1/$1+");
  return coolerSockets(plain).map((socket) => ({ socket }));
}

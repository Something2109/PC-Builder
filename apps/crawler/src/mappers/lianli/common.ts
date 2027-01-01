import { RecordReader } from "../core/reader";
import { LineRule, productLine } from "../core/series";
import { PartDraft } from "../core/types";

const LINES: readonly LineRule[] = [
  [/\bO11D?\b/i, "O11"],
  [/\bLANCOOL\b/i, "LANCOOL"],
  [/\bVector\b/i, "Vector"],
  [/\bUNI\s+FAN\b/i, "UNI FAN"],
  [/\bHydroShift\b/i, "HydroShift"],
  [/\b(?:GA\s+II|Galahad)\b/i, "Galahad"],
  [/\b(?:EDGE(?=\b|\d)|EG(?=\d))/i, "EDGE"],
  [/^SP(?=\d)/i, "SP"],
  [/^SX(?=\d)/i, "SX"],
  [/^RS(?=\d)/i, "RS"],
  [/^RB\s/i, "RB"],
  [/^A3[-\s]/i, "A3"],
  [/^A4[-\s]/i, "A4"],
  [/^B4[-\s]/i, "B4"],
  [/^Q58\b/i, "Q58"],
  [/^ODYSSEY\b/i, "ODYSSEY"],
  [/^SUP01\b/i, "SUP01"],
  [/^V3000\b/i, "V3000"],
];

/** The broad product line of a Lian Li model name (without the brand prefix). */
export const lianliSeries = (model: string) => productLine(model, LINES);

/** The colors of the products, with the last letters of their models and the typos of the pages. */
const COLORS = [
  { name: "Black", pattern: /\b(?:black|blck|balck)\b/i, letter: /[BX](?:-WDG?)?$/i },
  { name: "White", pattern: /\bwhite\b/i, letter: /W(?:-WDG?)?$/i },
  { name: "Silver", pattern: /\bsilver\b/i, letter: /A$/i },
  { name: "Snow", pattern: /\bsnow(?: edition)?\b/i, letter: /S$/i },
  { name: "Chrome", pattern: /\bchrome\b/i, letter: /C$/i },
  { name: "Pink", pattern: /\bpink\b/i, letter: /P$/i },
];
type Color = (typeof COLORS)[number];

const colorsOf = (text = "") => COLORS.filter(({ pattern }) => pattern.test(text));

/** `Edge Gold V2` for a table which only has the models. */
function names(record: RecordReader) {
  const read = (keys: string[]) =>
    keys.map((key) => ({ key, text: record.text(key) })).filter(({ text }) => text);
  const [code] = read(["MODEL NO.", "MODEL NUMBER", "MODEL", "MODEL NAME", "PRODUCT NAME"]);
  const [name] = read(["PRODUCT NAME", "MODEL NAME", "MODEL"]).filter(
    ({ key }) => key !== code?.key || key === "PRODUCT NAME"
  );
  const page = record.text("Product") ?? "";
  return {
    name: (name?.text ?? page).replace(/^Lian Li\s+/i, "").replace(/\s*\([^)]*\)/g, ""),
    codes: (code?.text ?? page).replace(/\s*\([^)]*\)/g, "").split(/\s*\/\s*/),
  };
}

/** The model, with its color when no letter of the model tells it. */
function codeName(text: string, color?: Color) {
  const model = color
    ? text
        .replace(/\bcolor\s*:/i, "")
        .replace(color.pattern, "")
        .replace(/\s+/g, " ")
        .trim()
    : text;
  return !color || color.letter.test(model) ? model : `${model} ${color.name}`;
}

type Naming = {
  /** What comes after the color. */
  suffix?: string;
  /** Correct the name of a model. */
  rename?: (name: string, code: string) => string;
};

/**
 * The parts of one column of a table: one for each model of `B4X/B4W`, or one for each color of
 * the models without any.
 */
export function variants(
  record: RecordReader,
  draft: PartDraft,
  { suffix = "", rename = (name) => name }: Naming = {}
): PartDraft[] {
  const { name: title, codes } = names(record);
  const listed = colorsOf(record.text("COLOR"));
  record.ignore(/^(?:WARRANTY|MATERIALS?)$/i);

  return codes.flatMap((code) => {
    const name = rename(title, code);
    const own = colorsOf(code);
    const byLetter = listed.filter(({ letter }) => listed.length > 1 && letter.test(code));
    const colors = [own, byLetter, listed].find((list) => list.length > 0) ?? [undefined];
    return colors.map((color) => {
      const finalName = [name, !color?.pattern.test(name) && color?.name, suffix]
        .filter(Boolean)
        .join(" ");
      return {
        ...draft,
        name: `Lian Li ${finalName}`,
        code_name: codeName(code, color),
        series: lianliSeries(finalName),
        url: record.text("url"),
        image_url: record.text("img"),
      };
    });
  });
}

/** The first value of the keys, without the dash of the empty cells. */
export function read(record: RecordReader, ...keys: string[]) {
  const text = record.text(...keys);
  return text === "–" ? undefined : text;
}

type Size = { length?: number; width?: number; height?: number };

const SIDES = { L: "length", D: "length", W: "width", H: "height" } as const;

/** `(D) 403mm x (W) 212mm x (H) 534mm`, `534mm (H) x 212mm (W)...` or `470 x 221 x 443(DxWxH)`. */
export function size(value?: string, hint = ""): Size {
  const text = value?.normalize("NFKC") ?? "";
  const before = [...text.matchAll(/\(\s*([LDWH])\s*\)\s*(\d+(?:\.\d+)?)/gi)];
  const after = [...text.matchAll(/(\d+(?:\.\d+)?)\s*(?:mm)?\s*\(\s*([LDWH])\s*\)/gi)];
  const pairs = [
    ...before.map(([, side, number]) => [side, number]),
    ...after.map(([, number, side]) => [side, number]),
  ];
  if (pairs.length === 0 && /DxWxH/i.test(text + hint)) {
    const numbers = text.match(/\d+(?:\.\d+)?/g) ?? [];
    pairs.push(...numbers.slice(0, 3).map((number, index) => ["DWH"[index], number]));
  }

  const result: Size = {};
  // A second size is the one without the feet, or of another layout
  for (const [side, number] of pairs) {
    result[SIDES[side.toUpperCase() as keyof typeof SIDES]] ??= Number(number);
  }
  return result.length && result.width && result.height ? result : {};
}

import { RecordReader } from "../core/reader";
import { coolerSockets, numbers } from "../core/values";

/** The website has no part numbers: the model with its color is the only name of a product. */
export function basics(record: RecordReader) {
  const model = record.text("Model") ?? "";
  // The texts under the specification, and what has no column
  record.ignore(/^(?:Fan(?: \d)? - )?(?:Intro|Q|A|Question|Answer|FAQ|Remark|Note)$|\?$/i);
  record.ignore("Category", /(?:Warranty|Weight.*|Colou?r|Materials?|Ampere|Life Expectancy)$/i);
  record.ignore(/(?:Screen (?:Size|Resolution)|(?:LCD|Digital).* Connector)$/i, /^Filter /);
  return {
    name: `Thermalright ${model}`,
    code_name: model,
    url: record.text("url"),
    image_url: record.text("img"),
  };
}

/** The highest number of `600~1800RPM`, `2400 RPM±10% (MAX)` or `71.5*3 CFM`. */
export function highest(text?: string): number | undefined {
  const values = numbers(
    text
      ?.normalize("NFKC")
      .replace(/±\s*\d+\s*(?:%|RPM)?/gi, " ")
      .replace(/\d*%.*$/, " ")
      .replace(/[*x×]\s*\d+(?=\D*$)/i, " ")
      .replace(/H\s*2\s*O/gi, " ")
  );
  return values.length > 0 ? Math.max(...values) : undefined;
}

type Size = { length?: number; width?: number; height?: number };

const NAMES = { L: "length", D: "length", W: "width", H: "height" } as const;

/**
 * `L153 mm x W140 mm x H166 mm`, `W94.8 mm x D70 mm x H77 mm` or
 * `Length 147mm x Width 123mm x Height 160mm`, by the letters.
 */
export function size(text?: string): Size {
  const sides = [...(text ?? "").matchAll(/\b([LWDH])[a-z]*\s*(\d+(?:\.\d+)?)/gi)];
  const result: Size = {};
  for (const [, letter, value] of sides) {
    result[NAMES[letter.toUpperCase() as keyof typeof NAMES]] ??= Number(value);
  }
  return result.length && result.width && result.height ? result : {};
}

/** `115X/1200/2011/-3/2066`: the mount of the 2011 is the one of the 2011-3. */
export const sockets = (record: RecordReader) =>
  coolerSockets(`${record.text("Intel") ?? ""} , ${record.text("AMD") ?? ""}`).map((socket) => ({
    socket,
  }));

/** `3 PIN 5V`, `5V/3Pin` or the older `4 PIN 12V`, for the pump or for a fan. */
export function lights(record: RecordReader, prefix = "") {
  const text = record.text(
    ...["ARGB Connector", "ARGB Port", "RGB Connector", "RGB Port"].map((name) => prefix + name)
  );
  if (/5\s*V/i.test(text ?? "")) return "3 pin 5V Addressable RGB" as const;
  return /12\s*V/i.test(text ?? "") ? ("4 pin 12V RGB" as const) : undefined;
}

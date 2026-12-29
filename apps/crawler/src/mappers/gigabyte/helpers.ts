import { RecordReader } from "../core/reader";
import { LineRule, productLine } from "../core/series";

const LINES: readonly LineRule[] = [
  [/\bAORUS\b/i, "AORUS"],
  [/\bAI\s+TOP\b/i, "AI TOP"],
  [/\bAERO\b/i, "AERO"],
  [/\bVISION\b/i, "VISION"],
  [/\bDESIGNARE\b/i, "DESIGNARE"],
  [/\bEAGLE\b/i, "EAGLE"],
  [/\bWINDFORCE\b/i, "WINDFORCE"],
  [/\bGAMING\b/i, "GAMING"],
  [/\bUD\b|\bGP-UD(?=\d)/i, "UD"],
];

/** The broad product line of a Gigabyte model name. */
export const gigabyteSeries = (name: string) => productLine(name, LINES);

const URL_PATTERN = /^https?:\/\/[^/\s]+\/\S+$/;

/** The text of the first key with a value, without the style sheets and invisible marks of the pages. */
export function read(record: RecordReader, ...keys: string[]): string | undefined {
  const lines = (record.text(...keys) ?? "")
    .replace(/[\u200b-\u200f\u202a-\u202e]/g, "")
    .replace(/：/g, ":")
    .split("\n")
    .map((line) => line.trim());
  // <style> blocks are always at the end, the reader only removes their tag
  const style = lines.findIndex((line) => line.endsWith("{"));
  const text = (style < 0 ? lines : lines.slice(0, style)).filter(Boolean).join("\n");
  return text || undefined;
}

const simplify = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "");

/**
 * The part number is the model itself on the old pages (`GV-N710D3-2GL`), and the end of the url on
 * the others (`GV-N407TSAI-TOP-16GD`). Without any, the model name is used.
 */
function partNumber(model: string, slug = "") {
  if (/^G[CVPBZ]-/.test(model) || !slug || simplify(slug) === simplify(model)) return model;
  return /^G[CVPBZ]-/.test(slug) || /^[A-Z]+\d[A-Z\d]*$/.test(slug) ? slug : model;
}

/** The revisions of `...-rev-10-11` or `(rev. 1.0/1.1)`, e.g. `1.0/1.1`. */
function revisions(model: string, slug = "") {
  const inUrl = slug.match(/-rev-(\d\d(?:-\d\d)*)/)?.[1];
  const list =
    inUrl?.split("-").map((digits) => `${digits[0]}.${digits[1]}`) ??
    model.match(/\(rev(.*)\)/i)?.[1].match(/\d\.\d/g);
  return list?.join("/");
}

/**
 * Name, code name and links. Each revision has its own page and specifications for the same part
 * number, so the code name has it as well: `GV-N3080EAGLE-10GD (rev. 2.0)`.
 */
export function basicInfo(record: RecordReader) {
  const model = read(record, "Model") ?? "";
  const url = read(record, "url");
  const image = read(record, "img");
  const page = url && URL_PATTERN.test(url) ? url : undefined;
  const slug = page?.split("/").pop();

  const number = partNumber(
    model.replace(/\s*\(rev.*\)/i, "").trim(),
    slug?.replace(/-rev-.*$/, "")
  );
  const revision = revisions(model, slug);

  return {
    name: model,
    code_name: revision ? `${number} (rev. ${revision})` : number,
    series: gigabyteSeries(model),
    url: page,
    image_url: image && URL_PATTERN.test(image) ? image : undefined,
  };
}

/** The highest number of a range such as `800~2300 RPM +/-10%`. */
export function highest(text?: string): number | undefined {
  const values = text
    ?.replace(/(?:\+\s*\/\s*-|±)\s*\d+\s*%/g, "")
    .replace(/mm\s*H2[0O]/gi, "")
    .match(/\d+(?:,\d{3})*(?:\.\d+)?/g)
    ?.map((value) => Number(value.replace(/,/g, "")));
  return values && Math.max(...values);
}

/** The lines `Label : value` by lower case label. */
export function labelled(text?: string): Record<string, string> {
  const result: Record<string, string> = {};
  for (const line of text?.split("\n") ?? []) {
    const [, label, value] = line.match(/^([^:]+?)\s*:\s*(.+)$/) ?? [];
    if (label) result[label.toLowerCase()] = value;
  }
  return result;
}

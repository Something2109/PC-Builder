import { Infos } from "@pc-builder/shared/part";

import { RecordReader } from "../core/reader";
import { MapContext, PartDraft } from "../core/types";
import { coolerSockets, dimensions } from "../core/values";

type Sockets = NonNullable<PartDraft[Infos.CPU_BLOCK_SOCKET]>;
type Size = { length?: number; width?: number; height?: number };

/** The text of the first key with a value, without the full-width characters of the website. */
export const read = (record: RecordReader, ...keys: string[]) =>
  record.text(...keys)?.normalize("NFKC");

/** The classes of the product in the list, by which the website filters it. */
export const readTags = (record: RecordReader) => read(record, "Tags")?.split(" ") ?? [];

/** `AKSERIES`, `AKDIGITALSERIES`, `LSSESERIES`. */
function series(tags: string[]) {
  const name = tags.find((tag) => tag.endsWith("SERIES"))?.slice(0, -"SERIES".length);
  return name?.replace(/^([A-Z]{2})(DIGITAL|SE)$/, "$1 $2");
}

/**
 * The part number, but the model name for the power supplies: they have one for each country,
 * on lines such as `6933412715351 R-PK750D-FA0B-CN`.
 */
function codeName(record: RecordReader, model: string) {
  const text = read(record, "P/N", "PN Code", "EAN P/N") ?? "";
  const codes = new Set(text.split(/\s+/).filter((word) => /[a-z].*-/i.test(word)));
  return codes.size === 1 ? [...codes][0] : model;
}

export function basics(record: RecordReader) {
  const name = read(record, "Model") ?? "";
  record.ignore("Net Weight", "Gross Weight", "EAN", "EAN Code");
  return {
    name,
    code_name: codeName(record, name),
    series: series(readTags(record)),
    url: record.text("url"),
    image_url: record.text("img"),
  };
}

const SIDES = { L: "length", W: "width", H: "height" } as const;

/**
 * `438mm*225mm*312.5mm(L×W×H)`, `150×140×86mm (W x L x H)`, or a key `Dimension (L×W×H)`: the
 * order is the one of the letters. Some fans and radiators have none: the smallest side is the thickness.
 */
export function size(
  record: RecordReader,
  keys: string[],
  field: string,
  context: MapContext,
  isFlat = false
): Size {
  const labelled = record.match(new RegExp(`^(?:${keys.join("|")}) \\(`, "i"))[0];
  const text = read(record, ...keys) ?? labelled?.text.normalize("NFKC");
  if (!text) return {};

  const sides = dimensions(text);
  const letters = `${text} ${labelled?.key ?? ""}`.match(
    /([LWH])\s*[x×]\s*([LWH])\s*[x×]\s*([LWH])/
  );
  const [a, b, c] = sides;
  // `Φ92×25 mm`, a round fan
  if (/^[ΦФØ]/.test(text) && b && !c) return { length: a, width: a, height: b };
  if (c && letters) {
    return Object.fromEntries(
      letters.slice(1).map((letter, index) => [SIDES[letter as keyof typeof SIDES], sides[index]])
    );
  }
  if (isFlat && c && a >= b && b >= c) return { length: a, width: b, height: c };
  context.issue(field, "sides in an unknown order", text);
  return {};
}

/** What the filters of the list are called on the website. */
const SOCKET_TAGS: Record<string, string> = {
  INTEL20662011V32011: "2066/2011-v3/2011",
  INTEL1851: "1851",
  INTEL1700: "1700",
  INTEL1200115111501155: "1200/1151/1150/1155",
  AMDTRX4TR4: "TRX4/TR4",
  AMDAM5: "AM5",
  AMDAM4: "AM4",
};

/** The specification has no sockets, only the list. */
export function sockets(record: RecordReader, context: MapContext): Sockets {
  const tags = readTags(record).filter((tag) => /^(?:INTEL|AMD)/.test(tag));
  return tags.flatMap((tag) => {
    const names = coolerSockets(SOCKET_TAGS[tag]);
    if (names.length === 0) context.issue(Infos.CPU_BLOCK_SOCKET, "unknown socket", tag);
    return names.map((socket) => ({ socket }));
  });
}

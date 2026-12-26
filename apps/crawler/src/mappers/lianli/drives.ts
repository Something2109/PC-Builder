import { Infos } from "@pc-builder/shared/part";

import { MapContext, PartDraft } from "../core/types";

type Drives = NonNullable<PartDraft[Infos.CASE_HARD_DRIVE]>;
type Counts = { "2.5": number; "3.5": number };

const SIZES = ["2.5", "3.5"] as const;

const sum = (list: Counts[]): Counts => ({
  "2.5": list.reduce((total, counts) => total + counts["2.5"], 0),
  "3.5": list.reduce((total, counts) => total + counts["3.5"], 0),
});
const most = (list: Counts[]): Counts => ({
  "2.5": Math.max(0, ...list.map((counts) => counts["2.5"])),
  "3.5": Math.max(0, ...list.map((counts) => counts["3.5"])),
});

/** `2 x 2.5" SSD`, `2.5" SSD x 2`, or `2 x 3.5" HDD | 2.5" SSD` for a bay taking either. */
function bay(text: string): Counts | undefined {
  const before = text.match(/(\d+)\s*x\s*(?:2\.5|3\.5)/i);
  const after = text.match(/(?:2\.5|3\.5)"?\s*(?:SSD|HDD)?\s*x\s*(\d+)/i);
  const count = Number((before ?? after)?.[1]);
  if (!count) return undefined;
  return { "2.5": text.includes("2.5") ? count : 0, "3.5": text.includes("3.5") ? count : 0 };
}

/**
 * The most drives of each size: `2 x 3.5" HDD or 3 x 2.5" SSD` has a choice, each line is another
 * place. Nothing is kept when a part is unclear, as the sums would be wrong.
 */
export function driveBays(text: string | undefined, context: MapContext): Drives {
  if (!text) return [];
  const cleaned = text
    .normalize("NFKC")
    .replace(/[″”“’'′"]+/g, '"')
    .replace(/×/g, "x")
    .replace(/\bSSDs\b/g, "SSD")
    .replace(/SSD(?=[A-Z])/g, "SSD\n")
    .replace(/\(or SSD\)/gi, '| 2.5" SSD')
    // Not the `(1)` of a list of choices
    .replace(/\([^)\d][^)]*\)/g, "")
    // A bay for either size has one count
    .replace(
      /(\d+\s*x\s*(?:2\.5|3\.5)"?\s*(?:SSD|HDD))\s*(?:or|\/)\s*((?:2\.5|3\.5)"?\s*(?:SSD|HDD))(?!\s*x)/gi,
      "$1 | $2"
    )
    // A choice over several lines
    .replace(/,?\s*\n\s*(?=(?:or\b|\+|&))/gi, " ")
    .replace(/(\bor|\+|&|\/)\s*\n/gi, "$1 ");

  const isUnclear =
    /\beach\b|\d\s*x\s*drive cage/i.test(cleaned) || /(?<![.\d]"\s?)\b(?:SSD|HDD) x/i.test(cleaned);
  // `SFX PSU Mode:` and `ATX PSU Mode:` are layouts of the same case
  const layouts = cleaned.split(/^.*PSU Mode:/im).map((layout) =>
    layout
      .split("\n")
      .filter((line) => /\d\.5|SSD|HDD/.test(line))
      .map((line) => line.split(/\bor\b|\//i).map((choice) => choice.split(/[+&]/).map(bay)))
  );
  if (isUnclear || layouts.flat(3).includes(undefined)) {
    context.issue(Infos.CASE_HARD_DRIVE, "unclear counts", text);
    return [];
  }

  const counts = most(
    layouts.map((lines) =>
      sum(lines.map((choices) => most(choices.map((c) => sum(c as Counts[])))))
    )
  );
  return SIZES.filter((size) => counts[size] > 0).map((form_factor) => ({
    place: "Drive Bay",
    form_factor,
    count: counts[form_factor],
  }));
}

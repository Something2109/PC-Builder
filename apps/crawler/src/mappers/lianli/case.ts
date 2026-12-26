import { Infos, Products } from "@pc-builder/shared/part";

import { fans, radiators } from "../core/case-places";
import { frontPorts } from "../core/case-ports";
import { psuFormFactor } from "../core/names";
import { MapContext, MapperSource } from "../core/types";
import { caseFormFactor, mainboardFormFactors, number, numbers } from "../core/values";
import { size, variants } from "./common";
import { driveBays } from "./drives";

/** Write every place as `Top: ` and every choice with a `/`. */
const placeLines = (text?: string) =>
  text
    ?.normalize("NFKC")
    .replace(/mm(?=[A-Z][a-z]+\s*[:(])/g, "mm\n")
    .replace(/\bor\b/gi, "/")
    .replace(/\s*slim fan\b/gi, "")
    .split("\n")
    .map((line) =>
      line
        .replace(/^\(?Up\b/i, "Top")
        .replace(/^(?:(?:Above|Under)(?: the)? )?PSU (?:Shroud|Chamber|Cover)\b/i, "PSU Shroud")
        .replace(/^\(?(Top|Front|Bottom|Rear|Side)(?: side| \d)?\)?\s*(?:\([^)]*\))?\s*:?/i, "$1: ")
    )
    .join("\n");

/** A place is there again for another layout of the case: the most fans are kept. */
function most<T extends object>(items: T[], count: (item: T) => number, key: (item: T) => string) {
  const result = new Map<string, T>();
  for (const item of items) {
    const known = result.get(key(item));
    if (!known || count(item) > count(known)) result.set(key(item), item);
  }
  return [...result.values()];
}

/** `7`, or the first line of `7 (for low profile card)`. */
function slots(text: string | undefined, context: MapContext) {
  if (!text || /^\d+\s*(?:$|\(|\n)/.test(text)) return number(text);
  context.issue("case_spec.expansion_slot", "not a single number", text);
  return undefined;
}

function graphicCardLength(text: string | undefined, context: MapContext) {
  const lengths = numbers(text).filter((value) => value >= 100);
  if (lengths.length > 1) {
    const field = "case_spec.max_graphic_card_length";
    context.issue(field, "several lengths, the longest is kept", text);
  }
  return lengths.length > 0 ? Math.max(...lengths) : undefined;
}

const Case: MapperSource = {
  file: "parts/lianli/case.json",
  product: Products.CASE,
  map(record, context) {
    const mainboards = record.match(/MOTHER-?\s?BOARD/i).map(({ text }) => text);
    // The fans, screens and other accessories are on the same pages
    if (mainboards.length === 0) {
      record.ignore(/./);
      return null;
    }
    record.ignore(
      /^INCL|HUB|^FAN CONNECTOR$|^SIZE$|WEIGHT|CAPACITY|VOLTAGE|INPUT|FILTER|RISER|SCREEN|LCD|RESOLUTION|REFRESH/i
    );

    const first = (pattern: RegExp) => record.match(pattern)[0];
    const dimension = first(/^DIMENSIONS?\b/i);
    const psu = record
      .match(/^(?:PSU|POWER SUPPLY)/i)
      .map(({ text }) => text)
      .join("\n");
    const drives = first(/^(?:STORAGE|DRIVES?)\b/i)?.text;
    const ports = first(/^I\/?O PORTS?$|^FRONT I\/O$/i)
      ?.text.split(/[\n,]/)
      .filter((line) => !/button/i.test(line))
      .join("\n");

    const supplies = psu
      .replace(/\([^)]*\)/g, "")
      .split(/[/\n]/)
      .flatMap((name) => psuFormFactor(name) ?? []);
    const cable = record.text("RISER CABLE GENERATION")?.match(/\d\.\d/)?.[0];
    return variants(
      record,
      {
        [Infos.CASE_SPEC]: {
          form_factor: caseFormFactor(record.text("CASE TYPE", "TYPE")),
          ...size(dimension?.text, dimension?.key),
          expansion_slot: slots(first(/^(?:PCIE )?(?:EXPANSION )?SLOTS?$/i)?.text, context),
          max_cooler_height: number(first(/CPU.*(?:HEI|CLEARANCE)/i)?.text, /mm/),
          max_graphic_card_length: graphicCardLength(
            first(/(?:GPU|VGA).*(?:LENGTH|CLEARANCE)|MAX.*GPU/i)?.text,
            context
          ),
          max_psu_length: number(psu, /mm/),
        },
        [Infos.CASE_MAIN]: mainboardFormFactors(mainboards.join("\n")).map((form_factor) => ({
          form_factor,
        })),
        [Infos.CASE_FAN]: most(
          fans(placeLines(first(/^FANS?(?: SUPPORT)?$/i)?.text), context),
          ({ count }) => count ?? 0,
          ({ case_side, form_factor }) => `${case_side} ${form_factor}`
        ),
        [Infos.CASE_RADIATOR]: most(
          radiators(
            // `1 x 360mm`, `360mm x 1`: there is always one
            placeLines(first(/^RADIATOR/i)?.text)?.replace(/\b1\s*[x×]\s*|\s*[x×]\s*1\b/gi, ""),
            context
          ),
          () => 1,
          ({ case_side, form_factor }) => `${case_side} ${form_factor}`
        ),
        [Infos.CASE_HARD_DRIVE]: driveBays(drives, context),
        [Infos.CASE_PSU]: [...new Set(supplies)].map((psu_support) => ({ psu_support })),
        [Infos.EXTERNAL_PORTS]: frontPorts(ports, context),
      },
      {
        suffix: cable && `PCIe ${cable}`,
        rename: (name, code) =>
          /^LANCOOL 3R\b/.test(code) ? `${name} RGB` : name.replace(/ (Wood) Edition/i, " $1"),
      }
    );
  },
};

export default Case;

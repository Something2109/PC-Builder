import { Case as CaseInterface, FormFactor } from "@pc-builder/shared/interface";
import { Infos } from "@pc-builder/shared/part";

import { psuFormFactor } from "../core/names";
import { MapContext, PartDraft } from "../core/types";

type Fans = NonNullable<PartDraft[Infos.CASE_FAN]>;
type Radiators = NonNullable<PartDraft[Infos.CASE_RADIATOR]>;
type Drives = NonNullable<PartDraft[Infos.CASE_HARD_DRIVE]>;

const SIDES: Record<string, CaseInterface.Side> = {
  top: "Top",
  bottom: "Bottom",
  front: "Front",
  rear: "Rear",
  back: "Rear",
  side: "Side",
  left: "Side",
  right: "Side",
};

type Place = { name?: string; side?: CaseInterface.Side; text: string };

/** The text of each place of `Top 120mm*3 or 140mm*2 <line> Rear: 120*1mm`. */
function places(text = ""): Place[] {
  const parts = text.split(
    /\b(top|bottom|front|rear|back|left|right|side(?: panel)?|(?:hard disk|main board) compartment|power supply chamber)(?![a-z])/i
  );
  const result: Place[] = parts[0].trim() ? [{ text: parts[0] }] : [];
  for (let i = 1; i < parts.length; i += 2) {
    const name = parts[i].toLowerCase().split(" ")[0];
    result.push({ name, side: SIDES[name], text: parts[i + 1] });
  }
  return result;
}

const fanSize = (value: string) => FormFactor.Fan.options.find((option) => option === value);

/**
 * `120mm*3 or 140mm*2`, `2 x 120mm / 2 x 140mm` and `120*1mm`: a row for each size. The same size
 * is there twice when the fans are sold with the case or not.
 */
export function fans(text: string | undefined, context: MapContext): Fans {
  // `12CM Fan*2`
  const all = places(text?.replace(/(\d+)\s*cm\b/gi, "$10mm"));
  // With a rear as well, the back is somewhere else
  const hasRear = all.some(({ name }) => name === "rear");
  return all.flatMap(({ name, side: place, text: options }): Fans => {
    const side = name === "back" && hasRear ? undefined : place;
    const counts = new Map<FormFactor.Fan, number>();
    for (const [, a, b] of options.matchAll(/(\d+)\s*(?:mm)?\s*(?:Fan\s*)?[*x]\s*(\d+)/gi)) {
      const [size, count] = fanSize(a) ? [fanSize(a), Number(b)] : [fanSize(b), Number(a)];
      if (size && count < 10) counts.set(size, Math.max(counts.get(size) ?? 0, count));
    }
    if (side && counts.size > 0) {
      return [...counts].map(([form_factor, count]) => ({ case_side: side, form_factor, count }));
    }
    if (/\d/.test(options)) {
      context.issue(Infos.CASE_FAN, "no matching side or size", options.trim());
    }
    return [];
  });
}

/** `Top 240/280/360*1`, `Top, up to 240mm`. */
export function radiators(text: string | undefined, context: MapContext): Radiators {
  return places(text).flatMap(({ side, text: options }): Radiators => {
    const sizes = FormFactor.Radiator.options.filter((size) =>
      new RegExp(`(?<!\\d)${size}(?!\\d)`).test(options)
    );
    if (side) return sizes.map((form_factor) => ({ case_side: side, form_factor }));
    if (sizes.length > 0) context.issue(Infos.CASE_RADIATOR, "no side", options.trim());
    return [];
  });
}

/** The radiators in the text of the fans: `1*140 mm fan (built-in)(140mm radiator can be installed)`. */
export function splitRadiators(text = "") {
  const radiator = /\((\d+)mm radiator can be installed\s*\)/gi;
  return {
    fanText: text.replace(radiator, " "),
    radiatorRows: places(text).flatMap(({ side, text: options }): Radiators =>
      [...options.matchAll(radiator)].map(([, size]) => ({
        case_side: side,
        form_factor: FormFactor.Radiator.options.find((option) => option === size),
      }))
    ),
  };
}

/**
 * The most drives of each size: `3.5HDD*2+2.5SSD*1 / 3.5HDD*1+2.5SSD*2` are two ways to fill the
 * same bays, while `2.5SSD*1 / 3.5HDD*8` has both.
 */
export function drives(text: string | undefined, context: MapContext): Drives {
  const most: Record<string, number> = {};
  for (const option of (text ?? "").replace(/\([^)]*\)/g, " ").split(/\bor\b|\//i)) {
    const counts: Record<string, number> = {};
    const found = option.matchAll(
      /(?<![\d.])(\d+)\s*\*\s*([23]\.5)(?!\d)|(?<![\d.])([23]\.5)"?\s*(?:SSD|HH?DD?)?\s*(?::?\s*(?:\*|up to)|:)\s*(\d+)/gi
    );
    for (const [, countBefore, sizeAfter, sizeBefore, countAfter] of found) {
      const size = sizeAfter ?? sizeBefore;
      counts[size] = (counts[size] ?? 0) + Number(countBefore ?? countAfter);
    }
    for (const [size, count] of Object.entries(counts)) {
      most[size] = Math.max(most[size] ?? 0, count);
    }
  }

  const rows = CaseInterface.HardDriveFormFactor.options
    .filter((size) => most[size])
    .map((form_factor) => ({ place: "Drive Bay" as const, form_factor, count: most[form_factor] }));
  if (text && rows.length === 0) {
    context.issue(Infos.CASE_HARD_DRIVE, "unknown drive bays", text);
  }
  return rows;
}

/** `ATX / M-ATX`, `PSII`, `SFX / SFX-L`. */
export function psuSupports(text: string) {
  const tokens = text.match(/SFX-?L|SFX|TFX|FLEX|ATX|PS\s*(?:II|2)\b/gi) ?? [];
  const sizes = tokens.map((token) => (/^PS/i.test(token) ? "ATX PS/2" : psuFormFactor(token)));
  return [...new Set(sizes)].map((psu_support) => ({ psu_support }));
}

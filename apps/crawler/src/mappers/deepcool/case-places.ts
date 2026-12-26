import { Case, FormFactor } from "@pc-builder/shared/interface";
import { Infos } from "@pc-builder/shared/part";

import { MapContext, PartDraft } from "../core/types";

type Fans = NonNullable<PartDraft[Infos.CASE_FAN]>;
type Radiators = NonNullable<PartDraft[Infos.CASE_RADIATOR]>;

/**
 * Split `Front: NA Top: 3×120mm/2x140mm <line> Rear: 1×120mm` at each place. The fans on the
 * shroud of the power supply have no side in the database.
 */
function places(text = ""): { place: string; side?: Case.Side; content: string }[] {
  const parts = text.replace(/\([^)]*\)/g, " ").split(/(PSU Shroud(?:ed)?|[a-z]+)\s*:/i);
  return parts.slice(1).flatMap((place, index) => {
    if (index % 2) return [];
    const side = Case.Side.options.find((name) => name.toLowerCase() === place.toLowerCase());
    const content = parts[index + 2]
      .replace(/\s+/g, " ")
      .replace(/[\s;,.]+$/, "")
      .trim();
    return /\d{2}/.test(content) ? [{ place, side, content }] : [];
  });
}

/** `3×120 / 2×140mm`, `120mm×3/140mm×2`; `1×120/80mm` is one fan of either size. */
export function fans(text: string | undefined, context: MapContext): Fans {
  return places(text).flatMap(({ place, side, content }): Fans => {
    if (!side) {
      context.issue(Infos.CASE_FAN, "no matching side", `${place}: ${content}`);
      return [];
    }

    let count: number | undefined;
    return content.split("/").flatMap((option): Fans => {
      const [, first, second] = option.match(/(\d+)\s*(?:mm)?\s*[x×*]\s*(\d+)/i) ?? [];
      const numbers = first ? [Number(first), Number(second)] : [];
      const size = first ? Math.max(...numbers) : Number(option.match(/\d+/)?.[0]);
      if (first) count = Math.min(...numbers);
      const form_factor = FormFactor.Fan.options.find((name) => name === String(size));
      if (form_factor && count) return [{ case_side: side, form_factor, count }];
      context.issue(Infos.CASE_FAN, "no matching size", `${place}: ${option.trim()}`);
      return [];
    });
  });
}

/** `Front: 120/140/240/280/360mm`. */
export function radiators(text: string | undefined, context: MapContext): Radiators {
  return places(text).flatMap(({ place, side, content }): Radiators => {
    // `Top: Pre-Installed 360mm`: the place is taken
    if (!side || /install/i.test(content)) {
      const reason = side ? "place of the installed radiator" : "no matching side";
      context.issue(Infos.CASE_RADIATOR, reason, `${place}: ${content}`);
      return [];
    }
    return (content.match(/\d+/g) ?? []).flatMap((size): Radiators => {
      const form_factor = FormFactor.Radiator.options.find((name) => name === size);
      if (form_factor) return [{ case_side: side, form_factor }];
      context.issue(Infos.CASE_RADIATOR, "no matching size", `${place}: ${size}`);
      return [];
    });
  });
}

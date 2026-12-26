import { Case as CaseInterface, ExternalPorts, FormFactor } from "@pc-builder/shared/interface";
import { Infos, Products } from "@pc-builder/shared/part";

import { accessory } from "../core/accessory";
import { audioPort, button, psuFormFactor } from "../core/names";
import { RecordReader } from "../core/reader";
import { MapContext, MapperSource, PartDraft } from "../core/types";
import {
  caseFormFactor,
  dimensions,
  mainboardFormFactors,
  number,
  numbers,
  usbGeneration,
} from "../core/values";
import { basics, parsed, readItems, tidy } from "./common";
import { splitItems } from "./split";

type Spec = NonNullable<PartDraft[Infos.CASE_SPEC]>;
type Fans = NonNullable<PartDraft[Infos.CASE_FAN]>;
type Radiators = NonNullable<PartDraft[Infos.CASE_RADIATOR]>;
type Drives = NonNullable<PartDraft[Infos.CASE_HARD_DRIVE]>;
type Ports = NonNullable<PartDraft[Infos.EXTERNAL_PORTS]>;

const { USB } = ExternalPorts.Peripheral;

const SIDES = CaseInterface.Side.options;

/**
 * `235*520*485 mm (W*H*D)`, `194 (W) x 531 (H) x 386 (D) mm`. The order changes when there is no
 * letter: only the width, always the smallest side of these towers, is known.
 */
export function caseSize(text: string | undefined, context: MapContext): Spec {
  const sizes = dimensions(text);
  if (sizes.length < 3) return {};
  const letters = text?.match(/\b[LWHD]\b/g)?.slice(0, 3) ?? [];
  if (letters.length < 3) {
    context.issue("case_spec", "height and depth in an unknown order", text);
    return { width: Math.min(...sizes) };
  }
  const side = (letter: RegExp) => sizes[letters.findIndex((value) => letter.test(value))];
  return { width: side(/W/), height: side(/H/), length: side(/[LD]/) };
}

/** `83 (additional vertical)` is 8 slots, and 3 more for a vertical card. */
export function expansionSlots(text = ""): number | undefined {
  const [, slots] = text.match(/^(\d)\s*\d\s*\(additional vertical\)/) ?? [];
  return slots ? Number(slots) : number(text);
}

/** `1 x 2.5" Bay2 x 2.5"/3.5" Combo Bay`: a combo bay takes either size. */
function drives(record: RecordReader, context: MapContext): Drives {
  const { items } = readItems(record, record.text("Drive Bays"), Infos.CASE_HARD_DRIVE, context);
  return items.flatMap(({ count, text }): Drives =>
    (["2.5", "3.5"] as const)
      .filter((size) => text.includes(`${size}"`))
      .map((form_factor) => ({ place: "Drive Bay", form_factor, count }))
  );
}

/** One key for each side, with one row for each size: `3 x 120 mm2 x 140 mm`. */
function fans(record: RecordReader, context: MapContext): Fans {
  return SIDES.flatMap((case_side) => {
    const text = record.text(`Cooling Support (${case_side})`)?.split("Radiator + Fan")[0];
    return splitItems(text).items.flatMap(({ count, text: size }): Fans => {
      const form = FormFactor.Fan.options.find((option) => size === `${option} mm`);
      if (form) return [{ case_side, form_factor: form, count }];
      context.issue(Infos.CASE_FAN, "no matching size", size);
      return [];
    });
  });
}

/** `120 mm140 mm240 mm`: the sizes that fit, one or the other. */
function radiators(record: RecordReader, context: MapContext): Radiators {
  return SIDES.flatMap((case_side) =>
    [...(record.text(`Radiator Support (${case_side})`) ?? "").matchAll(/(\d+) ?mm/g)].flatMap(
      ([size, value]): Radiators => {
        const form = FormFactor.Radiator.options.find((option) => option === value);
        if (form) return [{ case_side, form_factor: form }];
        context.issue(Infos.CASE_RADIATOR, "no matching size", size);
        return [];
      }
    )
  );
}

const CHOICE = /1 x USB 4\.0 Type C or 1 x USB 3\.2 Gen 2x2 Type C/;

function frontPorts(record: RecordReader, context: MapContext): Ports {
  const issue = (reason: string, text: string): Ports => {
    context.issue(Infos.EXTERNAL_PORTS, reason, text);
    return [];
  };
  const cell = tidy(record.text("Front I/O Port"));
  const choice = cell.match(CHOICE)?.[0];
  if (choice) issue("one or the other, depending on the region", choice);

  // The buttons have no count
  const buttons = cell.match(/(?:LED Control|Fan Control|Reset) Button/g) ?? [];
  const text = cell
    .replace(CHOICE, " ")
    .replace(/this spec might vary by region/, "")
    .replace(/(?:LED Control|Fan Control|Reset) Button/g, " ");

  const ports = readItems(record, text, Infos.EXTERNAL_PORTS, context).items.flatMap(
    ({ count, text: item }): Ports => {
      const audio = audioPort(item);
      if (audio) return [{ type: "Audio", name: audio, count }];
      const generation = usbGeneration(item);
      if (!generation) return issue("no matching port", item);
      // Only a Type-C port reaches 20 Gbps
      if (generation === "3.2" && !/Type C/.test(item)) return issue("unknown connector", item);
      const connector = /Type C/.test(item) ? "Type-C" : "Type-A";
      return [{ type: "Peripheral", name: USB.toString(generation, connector), count }];
    }
  );
  return [
    ...ports,
    ...buttons.flatMap((item): Ports => {
      const name = button(item);
      return name ? [{ type: "Interaction", name, count: 1 }] : issue("no matching button", item);
    }),
  ];
}

const Case: MapperSource = {
  file: "parts/odinapiasus/case.json",
  product: Products.CASE,
  map(record, context) {
    const boards = tidy(record.text("Motherboard Support"));
    // The holders of graphic cards are among the cases
    if (!boards) {
      record.ignore(/./);
      return accessory(basics(record));
    }
    record.ignore(
      /^(?:Tempered Glass|Pre-installed Fans|Removable Dust Filters|Weight)/,
      /^(?:Maximum Cable Management Space|AURA Sync|Note|Color|Materials?|Accessor(?:y|ies))/i
    );

    for (const name of new Set(boards.match(/(?:Mini-)?DTX/g))) {
      context.issue(Infos.CASE_MAIN, "no matching form factor", name);
    }
    const size = record.text("Case Size");
    const psu = record.text("Maximum PSU Length");

    return {
      ...basics(record),
      [Infos.CASE_SPEC]: {
        form_factor: parsed(caseFormFactor(size), size, "case_spec.form_factor", context),
        ...caseSize(record.text("Dimensions"), context),
        expansion_slot: expansionSlots(tidy(record.text("Expansion Slots"))),
        max_cooler_height: number(record.text("Maximum CPU Cooler Height")),
        // `140-180 mm`
        max_psu_length: psu ? Math.max(...numbers(psu)) : undefined,
        max_graphic_card_length: number(record.text("Maximum GPU Length"), /mm/),
      },
      [Infos.CASE_MAIN]: mainboardFormFactors(boards).map((form_factor) => ({ form_factor })),
      [Infos.CASE_FAN]: fans(record, context),
      [Infos.CASE_RADIATOR]: radiators(record, context),
      [Infos.CASE_HARD_DRIVE]: drives(record, context),
      // `160 mm (ATX or SFX)`
      [Infos.CASE_PSU]: (psu?.match(/\bATX\b|\bSFX\b/g) ?? []).map((name) => ({
        psu_support: psuFormFactor(name),
      })),
      [Infos.EXTERNAL_PORTS]: frontPorts(record, context),
    };
  },
};

export default Case;

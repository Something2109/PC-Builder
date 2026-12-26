import { Case as CaseInterface, ExternalPorts, FormFactor } from "@pc-builder/shared/interface";
import { Infos, Products } from "@pc-builder/shared/part";

import { button, psuFormFactor } from "../core/names";
import { RecordReader } from "../core/reader";
import { MapContext, MapperSource, PartDraft } from "../core/types";
import {
  caseFormFactor,
  dimensions,
  mainboardFormFactors,
  number,
  usbGeneration,
} from "../core/values";
import { basicInfo, read } from "./helpers";

type Fans = NonNullable<PartDraft[Infos.CASE_FAN]>;
type Radiators = NonNullable<PartDraft[Infos.CASE_RADIATOR]>;
type Drives = NonNullable<PartDraft[Infos.CASE_HARD_DRIVE]>;
type Ports = NonNullable<PartDraft[Infos.EXTERNAL_PORTS]>;
type Spec = NonNullable<PartDraft[Infos.CASE_SPEC]>;

const { USB } = ExternalPorts.Peripheral;
const { HDAudio } = ExternalPorts.Audio;

/**
 * `H=714 W=301 D=671 mm`. Without letters, a width in the middle means H x W x D like the labelled
 * ones, but a width in front is followed by the depth or the height depending on the page.
 */
function caseSize(text: string | undefined, context: MapContext): Spec {
  if (!text) return {};
  const labelled = text.match(/H[\s=]*([\d.]+)\D+W[\s=]*([\d.]+)\D+D[\s=]*([\d.]+)/);
  if (labelled) {
    const [height, width, length] = labelled.slice(1).map(Number);
    return { height, width, length };
  }

  const [a, b, c] = dimensions(text);
  if (!c) {
    context.issue("case_spec", "unknown size", text);
    return {};
  }
  if (/W x D x H/.test(text)) return { width: a, length: b, height: c };
  // The thin Mini-ITX desktops can lie flat: their smallest side is not always the width
  const smallest = Math.min(a, b, c);
  if (smallest === b && b > 100) return { height: a, width: b, length: c };
  if (smallest === a) {
    context.issue("case_spec", "height and depth in an unknown order", text);
    return { width: a };
  }
  context.issue("case_spec", "sides in an unknown order", text);
  return {};
}

const SIDES: Record<string, CaseInterface.Side> = {
  front: "Front",
  font: "Front",
  top: "Top",
  bottom: "Bottom",
  rear: "Rear",
  back: "Rear",
  side: "Side",
};

type SideOption = { place: string; side?: CaseInterface.Side; option: string };

/** Split `Front : 120mm x3 / 140mm x2 <line> Rear : 120mm x1` into the options of each side. */
function sideOptions(text = ""): SideOption[] {
  // Brackets repeat the fans already installed, or tell which ones are optional
  const clean = text.replace(/\([^)]*\)/g, " ").replace(/N\/A/g, "");
  const parts = clean.split(
    /\b(front|font|top|bottom|rear|back|side(?: panel)?|internal|LCS)\s*:/i
  );
  const result: SideOption[] = [];
  for (let i = 1; i < parts.length; i += 2) {
    const place = parts[i].toLowerCase();
    for (const option of parts[i + 1].split("/").map((part) => part.trim())) {
      if (option) result.push({ place, side: SIDES[place.split(" ")[0]], option });
    }
  }
  return result;
}

/** `120mm silent fan x1`, `2 x 12cm Fan` and `2x14cm`: one row for each size of each side. */
function fans(text: string | undefined, context: MapContext): Fans {
  return sideOptions(text).flatMap(({ place, side, option }): Fans => {
    const before = option.match(/(\d+)\s*x\s*(\d+)\s*(cm|mm|fan)/i);
    const after = option.match(/(\d+)\s*(cm|mm)\b.*[*x]\s*(\d+)/i);
    const [count, size, unit] = before
      ? [before[1], before[2], before[3]]
      : [after?.[3], after?.[1], after?.[2]];
    const millimeters = Number(size) * (unit?.toLowerCase() === "mm" ? 1 : 10);
    const form = FormFactor.Fan.options.find((value) => value === String(millimeters));
    if (!side || !form || !count) {
      context.issue(Infos.CASE_FAN, "no matching side or size", `${place}: ${option}`);
      return [];
    }
    return [{ case_side: side, form_factor: form, count: Number(count) }];
  });
}

/** `Front : 360mm / 280mm` has a row for each size; `Max 420mm` only says the largest one. */
function radiators(text: string | undefined, context: MapContext): Radiators {
  return sideOptions(text).flatMap(({ place, side, option }): Radiators => {
    const size = String(number(option, /mm/));
    const form = FormFactor.Radiator.options.find((value) => value === size);
    if (side && form) return [{ case_side: side, form_factor: form }];
    context.issue(Infos.CASE_RADIATOR, "no matching side or size", `${place}: ${option}`);
    return [];
  });
}

/**
 * The drives that fit at the same time: `2 + 1 (Replace from 3.5")` is 2, and the 2.5" drives using
 * the 3.5" bays only count when there is no 2.5" bay. In `3.5" x 1+5 (internal)` the first bay is
 * the external one of the floppy drive.
 */
function drives(record: RecordReader, context: MapContext): Drives {
  const bays = (pattern: RegExp) => record.match(pattern)[0]?.text.replace(/[“”″]/g, '"');
  const large = bays(/^3\.5.*Drive (Bays|Support)$/);
  const small = bays(/^2\.5.*Drive (Bays|Support)$/);

  const listed = [...(large ?? "").matchAll(/3\.5"\s*[x*]\s*(\d+)(?:\s*\+\s*(\d+))?/g)].pop();
  const count35 = listed ? (listed[2] ?? listed[1]) : large?.match(/^\d+(?!\.)/)?.[0];
  const count25 =
    small?.match(/^\d+(?!\.)/)?.[0] ?? large?.match(/2\.5"?\s*(?:SSD|HDD)?\s*[x*]\s*(\d+)/)?.[1];
  if (large && !count35) context.issue(Infos.CASE_HARD_DRIVE, "unknown drive bays", large);
  if (small && !count25) context.issue(Infos.CASE_HARD_DRIVE, "unknown drive bays", small);

  const rows: Drives = [];
  if (count35) rows.push({ place: "Drive Bay", form_factor: "3.5", count: Number(count35) });
  if (count25) rows.push({ place: "Drive Bay", form_factor: "2.5", count: Number(count25) });
  return rows;
}

/** `2 x USB 2.0`, `USB 3.0 *2`, `USB Type-C x1 USB 3.1 Gen2`. */
function usb(item: string): Ports | undefined {
  const count = item.match(/^(\d+)\s*x\s/) ?? item.match(/[x*]\s*(\d+)(?=\s|$)/);
  // The count would hide the version: `USB 3.0 x2`
  const name = count ? item.replace(count[0], " ") : item;
  const generation = usbGeneration(name.replace(/Gen-/i, "Gen "));
  if (!generation || !count) return undefined;
  const connector = /type-?c/i.test(item) ? "Type-C" : "Type-A";
  return [
    { type: "Peripheral", name: USB.toString(generation, connector), count: Number(count[1]) },
  ];
}

/** The front panel: `USB 3.0 x2 <line> HDMI x1`, `2 x USB 2.0 / 1 x IEEE1394 (Optional)`... */
function frontPorts(text: string | undefined, context: MapContext): Ports {
  if (!text) return [];
  const skip = (reason: string, item: string): Ports => {
    context.issue(Infos.EXTERNAL_PORTS, reason, item);
    return [];
  };

  const versions = text.split(" / ");
  if (versions.length === 2 && versions.every((version) => /USB.*HD AUDIO/.test(version))) {
    return skip("two versions of the panel", text);
  }

  const items = text
    .replace(/\(?\s*optional\s*\)/gi, " optional")
    .replace(/\(\s*(USB[^)]*)\)/gi, " $1")
    .replace(/\(\s*mic and\s+headphone\s*\)/gi, " microphone headphone")
    .replace(/\([^)]*\)/g, " ")
    .split(/[\n,/+]|&(?!\s*out)/i)
    .map((item) => item.trim())
    .filter(Boolean);

  return items.flatMap((item): Ports => {
    if (/optional/i.test(item)) return skip("optional port", item);
    if (/USB/i.test(item)) return usb(item) ?? skip("USB without speed or count", item);
    if (/headphone/i.test(item)) {
      // `1 x Audio Set (MIC and headphone)` is a set of two jacks, not a combo one
      return [
        { type: "Audio", name: HDAudio.toString("Mic-In"), count: 1 },
        { type: "Audio", name: HDAudio.toString("Line-Out"), count: 1 },
      ];
    }
    const name = button(item.replace(/ key$/i, " button"));
    if (name) return [{ type: "Interaction", name, count: 1 }];
    if (/HDMI/i.test(item)) return skip("HDMI without a version", item);
    if (/audio|AC['’]\s*97/i.test(item)) return skip("audio jacks not detailed", item);
    return skip("no matching port", item);
  });
}

const IGNORED = [
  /^5\.25" Drive Bays$/,
  /^(Color|Materials|Weight|Package Dimensions|Accessories)$/,
  /^(Dust Filters|RGB Lighting|Vertical GPU Mount)$/,
];

const Case: MapperSource = {
  file: "parts/gigabyte/case.json",
  product: Products.CASE,
  map: (record, context) => {
    record.ignore(...IGNORED);

    // The older cases have the supported mainboards in the form factor
    const form = read(record, "Case Form Factor");
    const tower = caseFormFactor(form);
    const boards = read(record, "M/B Type") ?? (tower ? undefined : form);
    for (const name of boards?.match(/CEB|XL-ATX/g) ?? []) {
      context.issue(Infos.CASE_MAIN, "no matching form factor", name);
    }

    const slots = read(record, "Expansion slots");
    const clearance = read(record, "Maximum Compatibility");
    const psu = psuFormFactor(read(record, "Power Supply Type") ?? "");
    const installed = read(record, "Pre-installed Fan");

    return {
      ...basicInfo(record),
      [Infos.CASE_SPEC]: {
        form_factor: tower,
        ...caseSize(read(record, "Dimensions"), context),
        // `8 + 2` and `7 or 2`: the second number is for a card on a vertical riser
        expansion_slot: slots === "None" ? 0 : number(slots),
        max_cooler_height: number(clearance?.match(/CPU Height.*/)?.[0], /mm/),
        max_psu_length: number(clearance?.match(/PSU Length.*/)?.[0], /mm/),
        max_graphic_card_length: number(clearance?.match(/(?:GPU|VGA) Length.*/)?.[0], /mm/),
      },
      [Infos.CASE_MAIN]: mainboardFormFactors(boards).map((form_factor) => ({ form_factor })),
      [Infos.CASE_FAN]: fans(read(record, "Fan Support") ?? installed, context),
      [Infos.CASE_RADIATOR]: radiators(read(record, "Radiator Support"), context),
      [Infos.CASE_HARD_DRIVE]: drives(record, context),
      [Infos.CASE_PSU]: psu ? [{ psu_support: psu }] : [],
      [Infos.EXTERNAL_PORTS]: frontPorts(read(record, "I/O Panel"), context),
    };
  },
};

export default Case;

import { ExternalPorts, FormFactor } from "@pc-builder/shared/interface";
import { Infos, Products } from "@pc-builder/shared/part";

import { audioPort, button, psuFormFactor } from "../core/names";
import { RecordReader } from "../core/reader";
import { MapContext, MapperSource } from "../core/types";
import {
  caseFormFactor,
  dimensions,
  mainboardFormFactors,
  number,
  usbGeneration,
} from "../core/values";
import { basics, millimeters, parsed, portRow, withColors } from "./common";

const SIDES = ["Top", "Bottom", "Front", "Rear", "Side"] as const;
type Side = (typeof SIDES)[number];

/** `Front: 3 x 120 mm / 2 x 140 mm` has the place and one item for each option. */
function places(lines: string[], field: string, context: MapContext) {
  return lines.flatMap((line) => {
    const [place, list = ""] = line.split(/\s*:\s*(.*)/);
    if (/^NA$/i.test(list)) return [];
    const side = SIDES.find((name) => name.toLowerCase() === place.toLowerCase());
    if (!side) {
      context.issue(field, "no matching side", line);
      return [];
    }
    const options = list.replace(/\([^)]*\)/g, "").split("/");
    return options.map((text) => ({ side, text: text.trim(), line }));
  });
}

function fans(record: RecordReader, context: MapContext) {
  return places(record.lines("Fan Size Support"), Infos.CASE_FAN, context).flatMap((item) => {
    const [, count, size] = item.text.match(/^(?:up to )?(\d+)\s*x\s*(\d+)\s*mm$/i) ?? [];
    const form_factor = FormFactor.Fan.options.find((option) => String(option) === size);
    if (form_factor) return [{ case_side: item.side, form_factor, count: Number(count) }];
    context.issue(Infos.CASE_FAN, "no matching fan size", `${item.side}: ${item.text}`);
    return [];
  });
}

function radiators(record: RecordReader, context: MapContext) {
  const items = places(record.lines("Radiator Size Support"), Infos.CASE_RADIATOR, context);
  const rows: { case_side: Side; form_factor: FormFactor.Radiator }[] = [];
  for (const { side, text } of items) {
    const size = text.match(/^(?:up to |\d\s*x\s*)?(\d+)\s*(?:mm)?$/i)?.[1];
    const form_factor = FormFactor.Radiator.options.find((option) => String(option) === size);
    if (form_factor) rows.push({ case_side: side, form_factor });
    if (!form_factor || /^up to/i.test(text)) {
      const reason = form_factor ? "the smaller sizes are not listed" : "no matching size";
      context.issue(Infos.CASE_RADIATOR, reason, `${side}: ${text}`);
    }
  }
  return rows;
}

/** `2 x 2.5"/3.5"` are two bays taking either drive, counted for both sizes, `2 x 2.5" / 2 x 3.5"` are four bays. */
function drives(record: RecordReader) {
  const text = record
    .lines("Drive Mount Support")
    .map((line) => line.replace(/[”“]|''/g, '"').replace(/\([^)]*\)/g, ""))
    .join("\n");
  const pattern = /(\d+)\s*x\s*(2\.5|3\.5)"(?:\s*\/\s*(3\.5)")?/g;
  return [...text.matchAll(pattern)].flatMap(([, count, ...sizes]) =>
    sizes.filter(Boolean).map((size) => ({
      place: "Drive Bay" as const,
      form_factor: size as "2.5" | "3.5",
      count: Number(count),
    }))
  );
}

function usb(text: string) {
  const generation = usbGeneration(text);
  // Every USB 2.0 port on the front of a case without a connector name is the common Type-A
  const type_c = /Type[\s-]C/i.test(text);
  const type_a = /Type[\s-]A/i.test(text) || generation === "2.0";
  if (!generation || (!type_c && !type_a)) return undefined;
  return ExternalPorts.Peripheral.USB.toString(generation, type_c ? "Type-C" : "Type-A");
}

function frontPort(text: string): string | undefined {
  // A socket named only "Audio" is always listed beside the one of the microphone
  if (/^(?:HD )?Audio(?:[\s-]out)?$/i.test(text)) return audioPort("Line-Out");
  if (/^Mic-in \/ Audio-out$|^Audio-out \/ Mic-in$/i.test(text)) return audioPort("Line-Out Mic");
  return /^USB/i.test(text) ? usb(text) : (audioPort(text) ?? button(text));
}

function ports(record: RecordReader, context: MapContext) {
  const items = record
    .lines("I/O Ports")
    .flatMap((line) => line.split(/\s*\/\s*(?=\d+\s*x|$)/))
    .filter(Boolean);
  return items.flatMap((item) => {
    const [, count, text = ""] = item.match(/^(\d+)\s*x\s*(.+)$/i) ?? [];
    if (/^LED/i.test(text)) return []; // The schema has no lighting button
    const rows = portRow(frontPort(text), Number(count));
    if (rows.length === 0) context.issue(Infos.EXTERNAL_PORTS, "no matching port", item);
    return rows;
  });
}

function formFactor(text: string | undefined): FormFactor.Case | undefined {
  // `Mid-Size`, `Micro ATX Tower`
  if (/^mid-size$/i.test(text ?? "")) return "Mid-Tower";
  if (/^micro[\s-]*atx[\s-]*tower$/i.test(text ?? "")) return "Micro-Tower";
  return caseFormFactor(text);
}

function psuLength(record: RecordReader, context: MapContext) {
  const support = record.text("Power Supply Support");
  const text = record.text("Maximum PSU Length") ?? support?.match(/max (?:up )?to.*/i)?.[0];
  if (!text) return undefined;
  if (!/above/i.test(text)) return number(text, /mm/);
  context.issue("case_spec.max_psu_length", "the maximum is not stated", text);
  return undefined;
}

const source: MapperSource = {
  file: "parts/msi/case.json",
  product: Products.CASE,
  map(record, context) {
    const [length, width, height] = dimensions(millimeters(record.text("Dimensions (DxWxH)")));
    const form = record.text("Case Form Factor");
    const supply = record.text("Power Supply Support");
    const boards = record.text("Motherboard Form Factor Support");

    record.ignore(
      /^(?:pre-installed|net weight|gross weight|maximum gpu height)/i,
      "Product Name",
      "Note"
    );

    return withColors({
      ...basics(record),
      [Infos.CASE_SPEC]: {
        form_factor: parsed(formFactor(form), form, "case_spec.form_factor", context),
        width,
        length,
        height,
        expansion_slot: number(record.text("Expansion Slots")),
        max_cooler_height: number(record.text("Maximum CPU Cooler Height"), /mm/),
        max_psu_length: psuLength(record, context),
        max_graphic_card_length: number(record.text("Maximum GPU Length"), /mm/),
      },
      [Infos.CASE_MAIN]: mainboardFormFactors(boards).map((form_factor) => ({ form_factor })),
      [Infos.CASE_PSU]: [{ psu_support: psuFormFactor(supply ?? "") }],
      [Infos.CASE_FAN]: fans(record, context),
      [Infos.CASE_RADIATOR]: radiators(record, context),
      [Infos.CASE_HARD_DRIVE]: drives(record),
      [Infos.EXTERNAL_PORTS]: ports(record, context),
    });
  },
};

export default source;

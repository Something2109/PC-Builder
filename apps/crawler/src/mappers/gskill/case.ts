import { Case as CaseInterface, ExternalPorts, FormFactor } from "@pc-builder/shared/interface";
import { Infos, Products } from "@pc-builder/shared/part";

import { audioPort, externalPortType, psuFormFactor } from "../core/names";
import { MapContext, MapperSource } from "../core/types";
import {
  caseFormFactor,
  dimensions,
  mainboardFormFactors,
  number,
  numbers,
  usbGeneration,
} from "../core/values";
import { readUrl } from "./url";

/** `(Front) 2x 120mm(Rear) 1x 120mm`: the text of each side. */
function sides(text?: string) {
  return [...(text ?? "").matchAll(/\(([A-Z][a-z]+)\)([^(]*)/g)].map(([, name, content]) => ({
    case_side: CaseInterface.Side.options.find((option) => option === name),
    content,
  }));
}

/** `3x 120mm / 2x 140mm` and `2x 120mm/140mm`: alternatives, the count is for each size. */
function fanOptions(text: string) {
  return [...text.matchAll(/(\d+)\s*x\s*(\d+mm(?:\/\d+mm)*)/g)].flatMap(([, count, sizes]) =>
    sizes.split("/").map((size) => ({
      form_factor: FormFactor.Fan.options.find((option) => size === `${option}mm`),
      count: Number(count),
    }))
  );
}

/** `USB 3.0`, `USB 3.1 Type-C`; a port without a connector is the usual Type-A. */
function usbPort(text: string) {
  const generation = usbGeneration(text);
  const connector = /Type-C/.test(text) ? "Type-C" : "Type-A";
  return generation && ExternalPorts.Peripheral.USB.toString(generation, connector);
}

/** `2x USB 3.01x USB 2.01x Line-Out`: the count of an item is glued to the previous item. */
function frontPorts(text: string | undefined, context: MapContext) {
  const items = (text ?? "").matchAll(/(\d)x\s*(USB(?: \d\.\d)?(?: Type-C)?|Line-Out|Mic-In)/g);
  return [...items].flatMap(([item, count, port]) => {
    const name = port.startsWith("USB") ? usbPort(port) : audioPort(port);
    if (!name) {
      context.issue("external_ports", "USB port without its speed", item);
      return [];
    }
    return [{ type: externalPortType(name), name, count: Number(count) }];
  });
}

/** `330mm230mm (w/ HDD installed)`: the drive can be left out, so the first length is the maximum. */
function graphicCardLength(text: string | undefined, context: MapContext) {
  const [length, ...others] = numbers(text);
  if (others.length > 0) {
    const field = "case_spec.max_graphic_card_length";
    context.issue(field, "shorter with other parts installed", text);
  }
  return length;
}

const Case: MapperSource = {
  file: "parts/gskill/case.json",
  product: Products.CASE,
  map(record, context) {
    const page = readUrl(record);
    if (!page) return null;

    const formFactor = record.text("Form Factor");
    const form_factor = caseFormFactor(formFactor);
    if (!form_factor) context.issue("case_spec.form_factor", "no matching value", formFactor);
    const [length, width, height] = dimensions(record.text("Dimensions (LxWxH)"));

    // A convertible bay holds a drive of either size, so it counts for both
    const convertible = number(record.text("2.5in/3.5in Drive Bay (Convertible)")) ?? 0;
    const drives = (["2.5", "3.5"] as const).map((size) => ({
      place: "Drive Bay" as const,
      form_factor: size,
      count: (number(record.text(`${size}in Drive Bay`)) ?? 0) + convertible,
    }));

    record.ignore(
      "Model Number",
      "Max GPU Slot Size",
      "Side Panel",
      "Case Lighting",
      "Weight, Product",
      "Warranty",
      "Additional Notes"
    );

    const part = {
      url: page.url,
      image_url: record.text("img"),
      [Infos.CASE_SPEC]: {
        form_factor,
        width,
        length,
        height,
        max_cooler_height: number(record.text("Max CPU Cooler Height")),
        max_graphic_card_length: graphicCardLength(record.text("Max GPU Length"), context),
      },
      [Infos.CASE_MAIN]: mainboardFormFactors(record.text("Motherboard Compatibility")).map(
        (mainboard) => ({ form_factor: mainboard })
      ),
      [Infos.CASE_FAN]: sides(record.text("Case Fan Compatibility")).flatMap(
        ({ case_side, content }) => fanOptions(content).map((fan) => ({ case_side, ...fan }))
      ),
      [Infos.CASE_RADIATOR]: sides(record.text("Radiator Compatibility")).flatMap(
        ({ case_side, content }) =>
          (content.match(/\d+(?=mm)/g) ?? []).map((size) => ({
            case_side,
            form_factor: FormFactor.Radiator.options.find((option) => option === size),
          }))
      ),
      [Infos.CASE_PSU]: [
        { psu_support: psuFormFactor(record.text("Power Supply Compatibility") ?? "") },
      ],
      [Infos.CASE_HARD_DRIVE]: drives.filter(({ count }) => count > 0),
      [Infos.EXTERNAL_PORTS]: frontPorts(record.text("Front Panel Ports"), context),
    };

    // `GC-AKGW1-MD2 (Black)GC-AWGW1-MD2 (White)`: one part number for each color
    const name = page.slug.replace(/-(?!ITX)/g, " ");
    const codes = (record.text("Part Number") ?? "").matchAll(/(GC-[A-Z0-9-]+)(?: \((\w+)\))?/g);
    return [...codes].map(([, code, color]) => ({
      ...part,
      name: color ? `${name} ${color}` : name,
      code_name: code,
    }));
  },
};

export default Case;

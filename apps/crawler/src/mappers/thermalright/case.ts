import { Infos, Products } from "@pc-builder/shared/part";

import { fans, radiators } from "../core/case-places";
import { frontPorts } from "../core/case-ports";
import { psuFormFactor } from "../core/names";
import { MapperSource } from "../core/types";
import { dimensions, mainboardFormFactors, number } from "../core/values";
import { basics } from "./common";

/** `Top: 120 mm x3/140 mm x2/Bottom: 120 mm x3`: a line for each place. */
const placeLines = (text?: string) =>
  text?.normalize("NFKC").replace(/\s*\/\s*(?=[A-Z][A-Za-z ]+:)/g, "\n");

const Case: MapperSource = {
  file: "parts/thermalright/case.json",
  product: Products.CASE,
  map(record, context) {
    const part = basics(record);
    record.ignore("Pre-Installed Fans", "RGB Support");

    const text = record.text("Dimension");
    const [length, width, height] = /\(LxWxH\)/i.test(text ?? "") ? dimensions(text) : [];
    const psu = record.text("Power Supply Type");
    const bays = (["3.5", "2.5"] as const).map((form_factor) => ({
      place: "Drive Bay" as const,
      form_factor,
      count: number(record.match(new RegExp(`^${form_factor.replace(".", "\\.")}`))[0]?.text),
    }));
    const ports = record
      .text("I/O Ports")
      ?.replace(/Headset Audio Jack/gi, "Headset")
      .replace(/(?:Power|Reset) Button\s*\/?/gi, "");

    return {
      ...part,
      [Infos.CASE_SPEC]: {
        length,
        width,
        height,
        expansion_slot: number(record.text("PCIe Slots", "Expansion Slots")),
        max_cooler_height: number(record.text("CPU Cooler Height Limit")),
        max_graphic_card_length: number(record.text("GPU Length Limit")),
        max_psu_length: number(psu, /mm/),
      },
      [Infos.CASE_MAIN]: mainboardFormFactors(record.text("Motherboard Support")).map(
        (form_factor) => ({ form_factor })
      ),
      [Infos.CASE_FAN]: fans(placeLines(record.text("Fan Support")), context),
      [Infos.CASE_RADIATOR]: radiators(placeLines(record.text("Radiator Support")), context),
      [Infos.CASE_HARD_DRIVE]: bays.filter(({ count }) => count),
      [Infos.CASE_PSU]: psu ? [{ psu_support: psuFormFactor(psu) }] : [],
      [Infos.EXTERNAL_PORTS]: frontPorts(ports, context),
    };
  },
};

export default Case;

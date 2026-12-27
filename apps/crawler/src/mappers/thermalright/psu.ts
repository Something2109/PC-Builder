import { Infos, Products } from "@pc-builder/shared/part";

import { psuFormFactor } from "../core/names";
import { MapperSource } from "../core/types";
import { efficiency, modular, number } from "../core/values";
import { basics, size } from "./common";

/** The width of each standard: the pages mix it with the length. */
const WIDTHS: Record<string, number> = { "ATX PS/2": 150, SFX: 125, "SFX-L": 125 };

const PSU: MapperSource = {
  file: "parts/thermalright/psu.json",
  product: Products.PSU,
  map(record) {
    const part = basics(record);
    record.ignore(/^(?:Input |Voltage|Fan Size|Operating Temperature|MTBF|Protections)/);

    const form_factor = psuFormFactor(record.text("Filter Power Size") ?? "");
    const { length, width, height } = size(record.text("Dimension"));
    const isSwapped = length === WIDTHS[form_factor ?? ""] && length !== width;
    const cables = record.text("Modular");

    return {
      ...part,
      [Infos.PSU_SPEC]: {
        wattage: number(record.text("Wattage")),
        efficiency: efficiency(record.text("Efficiency")),
        form_factor,
        width: isSwapped ? length : width,
        length: isSwapped ? width : length,
        height,
        modular: /fixed/i.test(cables ?? "") ? "Non-Modular" : modular(cables),
      },
    };
  },
};

export default PSU;

import { FormFactor } from "@pc-builder/shared/interface";
import { Infos, Products } from "@pc-builder/shared/part";

import { MapperSource } from "../core/types";
import { efficiency, modular, number } from "../core/values";
import { size, variants } from "./common";

/** `ATX 3.1` is a version, only the size tells the standard. */
function formFactor(width?: number, length?: number): FormFactor.PSU | undefined {
  if (width === 150) return "ATX PS/2";
  if (width !== 125 || !length) return undefined;
  return length > 100 ? "SFX-L" : "SFX";
}

const PSU: MapperSource = {
  file: "parts/lianli/psu.json",
  product: Products.PSU,
  map(record, context) {
    const wattage = number(record.text("MAX. DC OUTPUT"), /W/);
    // The hubs are on the same pages
    if (!wattage) {
      record.ignore(/./);
      return null;
    }
    record.ignore(/^COMBINED? |^INPUT |PFC|^PROTECTI|FAN|NOISE LEVEL|MTBF|TEMPERATURE|HUB/i);
    record.ignore("SAFETY APPROVAL", "FORM FACTOR", "ATX12V VERSION", "BEARING TYPE");

    const cables = record.text("CONNECTORS");
    if (cables) context.issue(Infos.PSU_CONNECTOR, "unclear counts", cables);

    // Some pages name the height as the width
    const text = record.text("DIMENSIONS");
    const { length, width = 0, height = 0 } = size(text);
    const sides = length ? [Math.max(width, height), Math.min(width, height)] : [];
    const form_factor = formFactor(sides[0], length);
    if (!form_factor) context.issue("psu_spec.form_factor", "no matching size", text);

    return variants(record, {
      [Infos.PSU_SPEC]: {
        wattage,
        efficiency: efficiency(
          record.text("CERTIFICATION", "EFFICIENCY CERTIFICATION", "EFFICIENCY")
        ),
        form_factor,
        width: sides[0],
        length,
        height: sides[1],
        modular: modular(record.text("POWER SUPPLY DESIGN", "DC OUTPUT CABLE")),
      },
    });
  },
};

export default PSU;

import { Infos, Products } from "@pc-builder/shared/part";

import { accessory } from "../core/accessory";
import { powerConnector, psuFormFactor } from "../core/names";
import { MapContext, MapperSource, PartDraft } from "../core/types";
import { dimensions, efficiency, number } from "../core/values";
import { basics, tidy } from "./common";

type Connectors = NonNullable<PartDraft[Infos.PSU_CONNECTOR]>;

/** `24/20-pin` is a 20 pin connector with 4 more: `20+4-pin`. */
const detachable = (name: string) =>
  name.replace(
    /(\d+)\/(\d+)-pin/,
    (_, all: string, base: string) => `${base}+${Number(all) - Number(base)}-pin`
  );

/**
 * The count follows the name: `MB 24/20-pin x 1CPU 4+4-pin x 2SATA x 8`, also `*8` and `x8`.
 * The names start with a letter, so the count has all the digits.
 */
export function psuConnectors(text: string, context: MapContext): Connectors {
  const items = [...text.matchAll(/([A-Z][^*]*?)\s*(?:\bx|\*)\s*(\d+)(?=[\sA-Z(]|$)/gi)];
  return items.flatMap(([, name, count]): Connectors => {
    const type = powerConnector(detachable(name.replace(/Periplheral/i, "Peripheral")));
    if (type) return [{ type, count: Number(count) }];
    context.issue(Infos.PSU_CONNECTOR, "no matching connector", `${name} x ${count}`);
    return [];
  });
}

const PSU: MapperSource = {
  file: "parts/odinapiasus/psu.json",
  product: Products.PSU,
  map(record, context) {
    record.ignore(
      /^(?:PFC Type|ATX Standard|MTBF|Protection Features|Hazardous Materials|AC Input Range)$/,
      /^(?:DC Output Voltage|Maximum Load|Combined Load|Package Contents|Weight|AURA SYNC)$/i,
      /^(?:Cybenetics|0dB|RGB Connector|Fan Size|Note|Warranty)/
    );
    if (record.text("Product Type") === "Uninterruptible Power Supply") {
      record.ignore(/./);
      return accessory(basics(record));
    }

    const size = record.text("Dimensions");
    const [length, width, height] = dimensions(size?.replace("Centimeter", "cm"));
    const form =
      psuFormFactor(record.text("Intel Form Factor", "Intel Specification") ?? "") ??
      (width === 150 && height === 86 ? "ATX PS/2" : undefined);
    if (!form) context.issue("psu_spec", "not the size of a known form factor", size);

    return {
      ...basics(record),
      [Infos.PSU_SPEC]: {
        wattage: number(record.text("Total Output"), /W/),
        efficiency: efficiency(record.text("Efficiency", "80 PLUS Efficiency")),
        form_factor: form,
        ...(form && { length, width, height }),
      },
      // The notes such as `(both PSU & component side)` are about the ends of the cable
      [Infos.PSU_CONNECTOR]: psuConnectors(
        tidy(record.text("Cable Connectors")).replace(/\([^)]*\)/g, " "),
        context
      ),
    };
  },
};

export default PSU;

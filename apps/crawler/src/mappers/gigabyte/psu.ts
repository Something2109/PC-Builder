import { Infos, Products } from "@pc-builder/shared/part";

import { powerConnector, psuFormFactor } from "../core/names";
import { MapContext, MapperSource, PartDraft } from "../core/types";
import { dimensions, efficiency, number } from "../core/values";
import { basicInfo, read } from "./helpers";

type Connectors = NonNullable<PartDraft[Infos.PSU_CONNECTOR]>;

/** `500mm+120mm+120mm*2, 500mm*1`: a cable has a connector at the end of each length. */
function countByLengths(lengths: string): number {
  return lengths.split(",").reduce((total, cable) => {
    const [connectors, cables = "1"] = cable.split("*");
    return total + (connectors.match(/\d+/g)?.length ?? 0) * Number(cables.trim());
  }, 0);
}

/**
 * Every `name x count`, one row for each type. The connectors sharing a cable are on one line:
 * `SATA x 3 + 4 Pin Peripheral x 1 : 500mm+120mm+120mm+120mm*1`; the lengths are
 * only needed when there is no count, as in `SATA : 500mm+120mm+120mm*1`.
 */
function connectors(text: string | undefined, context: MapContext): Connectors {
  const items = (text ?? "")
    .replace(
      /^([a-z][^:\n]*?)\s*:\s*(\d+(?:mm)?(?:\s*[+*,]\s*\d+(?:mm)?)*)\s*$/gim,
      (line, name: string, lengths: string) =>
        /x\s*\d+$/i.test(name) ? line : `${name} x ${countByLengths(lengths)}`
    )
    .replace(/\(*\d+(?:\+\d+)*mm.*/g, "")
    .replace(/(x\s*\d+)\s*[+,&:]/g, "$1\n")
    .split("\n")
    .map((item) => item.replace(/[\s:]+$/, "").trim())
    .filter(Boolean);

  return items.flatMap((item): Connectors => {
    const [, name, count] = item.match(/^(.*?)\s*x\s*(\d+)$/) ?? [];
    // `PCI-E 16 Pin to PCI-E 8 pin` is an adapter cable
    const type = name && !/ to /.test(name) ? powerConnector(name) : undefined;
    if (type) return [{ type, count: Number(count) }];
    context.issue(Infos.PSU_CONNECTOR, "no matching connector", item);
    return [];
  });
}

/** Every unit is a standard 150 x 86 mm ATX one: the other side is the depth, whatever its label. */
function size(text: string | undefined, context: MapContext) {
  const sides = dimensions(text);
  const [width, height] = [sides.indexOf(150), sides.indexOf(86)];
  const length = sides.find((_, index) => index !== width && index !== height);
  if (sides.length === 3 && width >= 0 && height >= 0) return { width: 150, height: 86, length };
  if (text) context.issue("psu_spec", "not the size of an ATX unit", text);
  return undefined;
}

const PSU: MapperSource = {
  file: "parts/gigabyte/psu.json",
  product: Products.PSU,
  map: (record, context) => {
    record.ignore(/^(PFC|Input |Efficiency|MTBF|Protection|Power Good|Hold Up|Regulatory)/);
    record.ignore("Fan Type", "Cable Type");

    return {
      ...basicInfo(record),
      [Infos.PSU_SPEC]: {
        wattage: number(read(record, "Output Capacity"), /W/),
        efficiency: efficiency(read(record, "80 PLUS")),
        // `Intel Form Factor ATX 12V v2.31`
        form_factor: psuFormFactor(read(record, "Type") ?? ""),
        ...size(read(record, "Dimension", "Dimensions"), context),
      },
      [Infos.PSU_CONNECTOR]: connectors(read(record, "Connectors"), context),
    };
  },
};

export default PSU;

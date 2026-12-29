import { InternalConnectors } from "@pc-builder/shared/interface";
import { Infos, Products } from "@pc-builder/shared/part";

import { RecordReader } from "../core/reader";
import { MapContext, MapperSource } from "../core/types";
import { dimensions, efficiency, modular, number } from "../core/values";
import { basics, millimeters, parsed } from "./common";

type Connector = { type: InternalConnectors.Power; count: number };

/** Every connector has its own key; the cell is the count, e.g. `1 (600W)`. */
const CONNECTORS: { key: string; type: InternalConnectors.Power }[] = [
  { key: "ATX (24 pin)", type: "ATX Main 20 + 4 pin" },
  { key: "EPS (4+4 pin)", type: "ATX 12V 4 + 4 pin" },
  { key: "EPS (8 pin)", type: "ATX 12V 4 + 4 pin" },
  { key: "PCI-E (6+2 pin)", type: "PCIe 6 + 2 pin" },
  { key: "PCI-E 5.0 (16 pin)", type: "12VHPWR" },
  { key: "PCI-E 5.1 (16 pin)", type: "12VHPWR" },
  { key: "SATA (15 pin)", type: "SATA" },
  { key: "MOLEX (4 pin)", type: "Molex 4 pin" },
  { key: "FDD (4 pin)", type: "Floppy Disk 4 pin" },
];

function connectors(record: RecordReader, context: MapContext): Connector[] {
  return CONNECTORS.flatMap(({ key, type }) => {
    const text = record.text(key);
    const count = Number(text?.match(/^(\d+)(?:\s*\(|$)/)?.[1]);
    if (count) return [{ type, count }];
    if (text) context.issue("psu_connector", "unknown count", `${key}: ${text}`);
    return [];
  });
}

/** The pages list the 150 mm wide side first or second, but the height always last. */
function size(text: string | undefined, context: MapContext) {
  const [first, second, height] = dimensions(millimeters(text));
  if (height !== undefined && (first === 150 || second === 150)) {
    return {
      width: 150,
      length: second === 150 ? first : second,
      height,
      // 150 x 86 mm is the cross section of an ATX PS/2 unit
      form_factor: height === 86 ? ("ATX PS/2" as const) : undefined,
    };
  }
  if (text) context.issue("psu_spec.length", "no 150 mm side", text);
  return {};
}

const source: MapperSource = {
  file: "parts/msi/psu.json",
  product: Products.PSU,
  map(record, context) {
    const rating = record.text("Efficiency Rating");
    const modularity = record.text("Modular");
    record.ignore(/^(?:fan|pfc|input|protection|power excursion)/i);

    return {
      ...basics(record),
      [Infos.PSU_SPEC]: {
        wattage: number(record.text("Power Watt"), /W/),
        efficiency: parsed(efficiency(rating), rating, "psu_spec.efficiency", context),
        modular: parsed(modular(modularity), modularity, "psu_spec.modular", context),
        ...size(record.text("Dimensions (DxWxH)", "Dimensions"), context),
      },
      [Infos.PSU_CONNECTOR]: connectors(record, context),
    };
  },
};

export default source;

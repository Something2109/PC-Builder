import { InternalConnectors } from "@pc-builder/shared/interface";
import { Infos, Products } from "@pc-builder/shared/part";

import { accessory } from "../core/accessory";
import { memoryCell, ssdFormFactor } from "../core/names";
import { MapContext, MapperSource, PartDraft } from "../core/types";
import { driveCapacity, megabytes, megabytesPerSecond, memoryType, number } from "../core/values";
import { basicInfo, read } from "./helpers";

/** The M.2 and 2.5" drives; the add-in cards and external drives have no value in the schema. */
function connection(form = "", bus = "", context: MapContext) {
  const form_factor = ssdFormFactor(form);
  if (form && !form_factor) context.issue("ssd_spec.form_factor", "no matching form factor", form);

  let connector: InternalConnectors.Storage.SSD | undefined;
  if (bus.startsWith("SATA")) connector = "SATA";
  else if (bus.startsWith("PCI") && form_factor?.startsWith("M.2")) connector = "M.2 PCIe";
  else if (bus) context.issue("ssd_spec.interface", "no matching interface", bus);
  return { form_factor, interface: connector };
}

/** `DDR4 2GB`, `256MB`; `DDR3L 2Gb` is in gigabits. */
function cache(text: string | undefined, context: MapContext): PartDraft[Infos.STORAGE_CACHE] {
  if (!text) return undefined;
  if (/per SSD/.test(text)) {
    context.issue("storage_cache.capacity", "size of one of the drives of the card", text);
    return undefined;
  }
  const gigabits = text.match(/(\d+)Gb\b/)?.[1];
  return {
    type: memoryType(text),
    capacity: gigabits ? (Number(gigabits) * 1024) / 8 : megabytes(text)[0],
  };
}

const SSD: MapperSource = {
  file: "parts/gigabyte/ssd.json",
  product: Products.SSD,
  map: (record, context) => {
    // The cards that take M.2 drives have no storage
    if (read(record, "Storage Interface")) {
      record.ignore(/./);
      return accessory(basicInfo(record), { interface: read(record, "Interface") });
    }
    record.ignore(/^(Power Consumption|Temperature|Random |Mean time)/);
    record.ignore("Max. Operating Power", "Test Configuration", "Compatibility");
    record.ignore("Dimension", "Note");

    const basic = basicInfo(record);
    const nand = read(record, "NAND");
    const memory_type = memoryCell(nand ?? "");
    if (nand && !memory_type) context.issue("ssd_spec.memory_type", "no cell type", nand);

    const endurance = read(record, "Warranty")?.match(/([\d,]+)\s*TBW(\s*\/\s*per SSD)?/);
    if (endurance?.[2]) {
      context.issue("ssd_spec.tbw", "endurance of one of the drives of the card", endurance[0]);
    }

    return {
      ...basic,
      [Infos.SSD_SPEC]: {
        memory_type,
        // Two pages only have it in the name
        capacity: driveCapacity(read(record, "Total Capacity") ?? basic.name),
        tbw: endurance?.[2] ? undefined : number(endurance?.[1]),
        ...connection(read(record, "Form Factor"), read(record, "Interface"), context),
      },
      [Infos.STORAGE_PERF]: {
        read_speed: megabytesPerSecond(read(record, "Sequential Read speed"))[0],
        write_speed: megabytesPerSecond(read(record, "Sequential Write speed"))[0],
      },
      [Infos.STORAGE_CACHE]: cache(read(record, "External DDR Cache"), context),
    };
  },
};

export default SSD;

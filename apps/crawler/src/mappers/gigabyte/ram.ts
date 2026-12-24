import { Infos, Products } from "@pc-builder/shared/part";

import { MapperSource } from "../core/types";
import { dataRates, gigabytes, memoryType, number, numbers } from "../core/values";
import { basicInfo, read } from "./helpers";

const RAM: MapperSource = {
  file: "parts/gigabyte/ram.json",
  product: Products.RAM,
  map: (record, context) => {
    record.ignore(/^(SPD |LED|RGB|AORUS Memory Boost|Product Dimensions)/);
    record.ignore("Multi-Channel Kit", "Heatspreader Color", "Performance Profile", "Warranty");
    record.ignore("Compatibility", "Speed Rating", "Feature");

    const capacity = read(record, "Capacity");
    const latency = read(record, "Tested Latency");
    // One line for Intel and another for AMD, without a common value
    const isCommon = !latency?.includes("\n");
    if (!isCommon) context.issue("ram_spec.latency", "depends on the platform", latency);

    return {
      ...basicInfo(record),
      [Infos.RAM_SPEC]: {
        speed: dataRates(read(record, "Tested Speed"))[0],
        capacity: gigabytes(capacity)[0],
        // A capacity without `kit (2x8GB)` is a single module
        kit: number(capacity, /x\s*\d+\s*GB/) ?? 1,
        voltage: number(read(record, "Tested Voltage"), /V/),
        latency: latency && isCommon ? numbers(latency.replace(/-/g, " ")) : undefined,
        // Only full size modules have 288 pins
        form_factor: read(record, "Package Memory Pin") === "288" ? "DIMM" : undefined,
        interface: memoryType(read(record, "Memory Type")),
      },
    };
  },
};

export default RAM;

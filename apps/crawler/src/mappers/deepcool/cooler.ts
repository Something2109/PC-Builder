import { Infos, Products } from "@pc-builder/shared/part";

import { MapperSource } from "../core/types";
import { basics, size, sockets } from "./common";
import { fanSpec, light } from "./fan-spec";

/** Air coolers: the older pages only have the size of the whole cooler as `Overall Dimension`. */
const Cooler: MapperSource = {
  file: "parts/deepcool/cooler.json",
  product: Products.COOLER,
  map(record, context) {
    record.ignore("Heatsink Dimensions", "Heatpipe", "LED Power Consumption", /^Display /);
    const keys = ["Product Dimensions", "Overall Dimensions", "Overall Dimension"];

    return {
      ...basics(record),
      [Infos.RADIATOR_SPEC]: size(record, keys, "radiator_spec", context),
      [Infos.FAN_SPEC]: { ...fanSpec(record, context), rgb: light(record) },
      [Infos.CPU_BLOCK_SOCKET]: sockets(record, context),
    };
  },
};

export default Cooler;

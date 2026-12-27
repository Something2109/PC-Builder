import { Infos, Products } from "@pc-builder/shared/part";

import { MapperSource } from "../core/types";
import { basics } from "./common";
import { fanSpec } from "./fan-spec";

const Fan: MapperSource = {
  file: "parts/thermalright/fan.json",
  product: Products.FAN,
  map(record, context) {
    const part = basics(record);
    const spec = fanSpec(record, record.text("Fan") ? "Fan - " : "", context, "Dimension");
    // The covers and cables are in the same list
    if (!spec.speed) {
      record.ignore(/./);
      return null;
    }
    // `TL-S12 X3` is a box of three
    const box = Number(part.code_name.match(/\bX([2-9])$/)?.[1] ?? 1);
    return { ...part, [Infos.FAN_SPEC]: { ...spec, count: box * (spec.count ?? 1) } };
  },
};

export default Fan;

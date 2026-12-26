import { FormFactor } from "@pc-builder/shared/interface";
import { Infos, Products } from "@pc-builder/shared/part";

import { MapperSource } from "../core/types";
import { basics } from "./common";
import { fanSpec, light } from "./fan-spec";

const Fan: MapperSource = {
  file: "parts/deepcool/fan.json",
  product: Products.FAN,
  map(record, context) {
    const part = basics(record);
    record.ignore("Specification", "LED Power Consumption");

    // `RF120M 5 IN 1`, `FD12 V2 3IN1`
    const pack = part.name.match(/(\d)\s*IN\s*1\b/i)?.[1];
    const { length, width, ...spec } = fanSpec(record, context);
    // A single frame of 360 x 120 mm has three fans
    const joined = length && width ? length / width : 1;
    const isFrame = joined > 1 && FormFactor.Fan.options.some((side) => side === String(width));
    if (isFrame) {
      context.issue("fan_spec", "size of the joined fans", `${length} x ${width}`);
    }

    return {
      ...part,
      [Infos.FAN_SPEC]: {
        ...spec,
        ...(isFrame ? {} : { length, width }),
        count: Number(pack ?? 1) * (isFrame ? Math.floor(joined) : 1),
        rgb: light(record),
      },
    };
  },
};

export default Fan;

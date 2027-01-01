import { FormFactor } from "@pc-builder/shared/interface";
import { Infos, Products } from "@pc-builder/shared/part";

import { MapperSource } from "../core/types";
import { metal, number } from "../core/values";
import { basics, read, readTags, size, sockets } from "./common";
import { fanSpec, light, pins } from "./fan-spec";

const AIO: MapperSource = {
  file: "parts/deepcool/aio.json",
  product: Products.AIO,
  map(record, context) {
    record.ignore("Tube length", "Pump Speed", "Pump Noise", "Pump Rated Current", /^Display /);

    const radiator = size(record, ["Radiator Dimensions"], "radiator_spec", context, true);
    const tag = readTags(record).find((name) => /^RadiatorSize\d/.test(name));
    // The tanks make a radiator 15 to 50 mm longer than its fans
    const form = FormFactor.Radiator.options.find((option) => tag === `RadiatorSize${option}MM`);
    const extra = (radiator.length ?? 0) - Number(form);
    const fits = extra > 0 && extra < 60;
    if (tag && !fits) {
      context.issue("radiator_spec.form_factor", "not the size of the list", tag);
    }

    const fan = fanSpec(record, context);
    const count = Number(form) / Number(fan.form_factor);
    // `360×120×25 mm` is the frame of all the fans, not the length of one
    if (fan.length && fan.width && fan.length >= 2 * fan.width) delete fan.length;
    // `2.4 W(PUMP)/ 2.1 W(FAN×2)`: the parts with a light
    const rgb = light(record);
    const lights = read(record, "LED Power Consumption") ?? "";
    if (rgb && !/PUMP|FAN/i.test(lights)) {
      context.issue("fan_spec.rgb", "light without its place", lights);
    }

    return {
      ...basics(record),
      [Infos.RADIATOR_SPEC]: {
        ...radiator,
        form_factor: fits ? form : undefined,
        material: metal(read(record, "Radiator Material")),
      },
      [Infos.FAN_SPEC]: {
        ...fan,
        count: fits && Number.isInteger(count) ? count : undefined,
        rgb: /FAN/i.test(lights) ? rgb : undefined,
      },
      [Infos.PUMP_SPEC]: {
        ...size(record, ["Pump Dimensions"], "pump_spec", context),
        voltage: number(read(record, "Pump Rated Voltage"), /V/),
        wattage: number(read(record, "Pump Power Consumption"), /W/),
        control_connector: pins(read(record, "Pump Connector")),
      },
      [Infos.CPU_BLOCK_SPEC]: { rgb: /PUMP/i.test(lights) ? rgb : undefined },
      [Infos.CPU_BLOCK_SOCKET]: sockets(record, context),
    };
  },
};

export default AIO;

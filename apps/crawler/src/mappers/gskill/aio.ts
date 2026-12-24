import { FormFactor } from "@pc-builder/shared/interface";
import { Infos, Products } from "@pc-builder/shared/part";

import { MapperSource } from "../core/types";
import { bearing, coolerSockets, dimensions, metal, number, numbers } from "../core/values";
import { readUrl } from "./url";

/** The maximum of `23.6~93.5 CFM` or `102.5 CFM (Max.)`. */
const highest = (text?: string) => {
  const values = numbers(text?.replace(/mmH2O/i, ""));
  return values.length > 0 ? Math.max(...values) : undefined;
};

const AIO: MapperSource = {
  file: "parts/gskill/aio.json",
  product: Products.AIO,
  map(record, context) {
    const page = readUrl(record);
    const code = record.text("Part Number");
    if (!page || !code) return null;

    const model = record.text("Model Number");
    const radiator = dimensions(record.text("Dimensions (Radiator)"));
    const fan = dimensions(record.text("Fan Dimensions"));
    const bearingText = record.text("Fan Bearing");
    const fanBearing = bearing(bearingText);
    if (!fanBearing) context.issue("fan_spec.bearing", "no matching value", bearingText);

    record.ignore("Dimensions (Water Block)", "Tube Length", "Tube Material", "Warranty");

    return {
      name: page.slug.replace(/-/g, " "),
      code_name: code,
      url: page.url,
      image_url: record.text("img"),
      // `Copper, Plastic`: the only metal of the block
      [Infos.CPU_BLOCK_SPEC]: { plate: metal(record.text("Material (Water Block)")) },
      [Infos.CPU_BLOCK_SOCKET]: coolerSockets(record.text("Socket Compatibility")).map(
        (socket) => ({ socket })
      ),
      [Infos.RADIATOR_SPEC]: {
        form_factor: FormFactor.Radiator.options.find((size) => model?.endsWith(` ${size}`)),
        length: radiator[0],
        width: radiator[1],
        height: radiator[2],
        material: metal(record.text("Material (Radiator)")),
      },
      [Infos.FAN_SPEC]: {
        form_factor: FormFactor.Fan.options.find((size) => Number(size) === fan[0]),
        width: fan[0],
        length: fan[1],
        height: fan[2],
        count: number(record.text("Fan Quantity")),
        // `DC 12V, 0.23A, 2.76W`
        voltage: number(record.text("Fan Power Consumption"), /V/),
        speed: number(record.text("Fan Speed")),
        airflow: highest(record.text("Fan Airflow")),
        noise: highest(record.text("Fan Noise")),
        static_pressure: highest(record.text("Fan Air Pressure")),
        bearing: fanBearing,
        connector: /4-pin/i.test(record.text("Fan Connector") ?? "") ? "4 pin" : undefined,
      },
    };
  },
};

export default AIO;

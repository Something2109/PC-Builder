import { FormFactor } from "@pc-builder/shared/interface";
import { Infos, Products } from "@pc-builder/shared/part";

import { MapperSource } from "../core/types";
import { metal, number } from "../core/values";
import { basics, lights, size, sockets } from "./common";
import { coolerFans, fanSpec } from "./fan-spec";

const AIO: MapperSource = {
  file: "parts/thermalright/aio.json",
  product: Products.AIO,
  map(record, context) {
    const part = basics(record);
    const socket = sockets(record);
    // The separate parts of the older water cooling are in the same list
    if (socket.length === 0) {
      record.ignore(/./);
      return null;
    }

    const name = part.code_name.match(/(?<!\d)(120|140|240|280|360|420)(?!\d)/)?.[1];
    const form_factor = FormFactor.Radiator.options.find((option) => option === name);
    // The older pages have no part for the fan
    const hasFan = Boolean(record.text("Fan"));
    const fans = hasFan ? coolerFans(record, context) : fanSpec(record, "", context);
    const count = Number(form_factor) / Number(fans.form_factor);
    const pins = hasFan ? record.text("Connector")?.match(/([34])\s*pin/i)?.[1] : undefined;
    // The small fan on the pump of some, and what has no column
    if (hasFan) record.ignore("Fan Rated Speed", "Air Pressure", "Air Flow", "Noise Level");
    record.ignore(/^Pump (?:Rated Speed|MTTF|Noise Level|Solution)$/);

    return {
      ...part,
      [Infos.RADIATOR_SPEC]: {
        form_factor,
        // Sic
        ...size(record.text("Radiator Dimensions", "Radiator Fimensions")),
        material: metal(record.text("Radiator")),
      },
      [Infos.PUMP_SPEC]: {
        ...size(record.text("Pump Dimensions", "Water Block Dimensions", "Dimensions")),
        voltage: number(record.text("Pump Rated Voltage", "Rated voltage"), /V/),
        wattage: number(record.text("Pump Power Consumption"), /W/),
        control_connector: pins ? (`${pins} pin` as "4 pin" | "3 pin") : undefined,
        rgb: hasFan ? lights(record) : undefined,
      },
      [Infos.FAN_SPEC]: {
        ...fans,
        count: fans.count ?? (Number.isInteger(count) ? count : undefined),
      },
      [Infos.CPU_BLOCK_SOCKET]: socket,
    };
  },
};

export default AIO;

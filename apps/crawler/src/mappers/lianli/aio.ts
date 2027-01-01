import { FormFactor } from "@pc-builder/shared/interface";
import { Infos, Products } from "@pc-builder/shared/part";

import { MapperSource } from "../core/types";
import { coolerSockets, dimensions, metal } from "../core/values";
import { read, variants } from "./common";
import { fanSpec } from "./fan-spec";

/** The fans in the length: a radiator of 400 x 122 mm is a 360 mm one. */
function radiatorSize([length, width]: number[]) {
  const fan = width > 130 ? 140 : 120;
  const size = String(Math.floor(length / fan) * fan);
  return FormFactor.Radiator.options.find((option) => option === size);
}

const AIO: MapperSource = {
  file: "parts/lianli/aio.json",
  product: Products.AIO,
  map(record, context) {
    const sockets = record.match(/SOCK|PLATFORM/i).map(({ text }) => text);
    // The tables which compare the fans
    if (sockets.length === 0) {
      record.ignore(/./);
      return null;
    }

    const sides = dimensions(
      read(record, "RADIATOR DIMENSIONS", "RADIATOR DIMENSION", "RADIATOR SIZE")
    );
    // Some pages list the width of the radiator before its length
    const radiator = [...sides.slice(0, 2).sort((a, b) => b - a), ...sides.slice(2)];
    const pump = dimensions(
      read(
        record,
        "PUMP HEAD DIMENSION",
        "PUMP HEAD DIMENSIONS",
        "WATER BLOCK DIMENSION",
        "WATER BLOCK DIMENSIONS",
        "PUMP SIZE"
      )
    );
    const form_factor = radiatorSize(radiator);
    const fans = fanSpec(record, context);
    const count = Number(form_factor) / Number(fans?.form_factor);
    record.ignore("TYPE", /^(?:WATER )?PUMP (?:SPEED|NOISE|SOLUTION)/i, /^TUB(?:E|ING) LENGTH$/i);
    record.ignore(/^RADIATOR (?:DESIGN|FINS)$/i, /DISPLAY|SCREEN|LCD|BRIGHTNESS|LED COLOR/i);
    record.ignore("WATER BLOCK TYPE", "INCLUDED PUMP BLOCK CAPS");

    return variants(
      record,
      {
        [Infos.RADIATOR_SPEC]: {
          form_factor,
          length: radiator[0],
          width: radiator[1],
          height: radiator[2],
          material: metal(record.text("RADIATOR MATERIAL")),
        },
        [Infos.PUMP_SPEC]: { length: pump[0], width: pump[1], height: pump[2] },
        [Infos.FAN_SPEC]: fans && { ...fans, count: Number.isInteger(count) ? count : undefined },
        [Infos.CPU_BLOCK_SOCKET]: coolerSockets(sockets.join(" , ")).map((socket) => ({ socket })),
      },
      { rename: (name) => (/\d{3}/.test(name) ? name : `${name} ${form_factor ?? ""}`.trim()) }
    );
  },
};

export default AIO;

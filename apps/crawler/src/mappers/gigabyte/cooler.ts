import { FormFactor } from "@pc-builder/shared/interface";
import { Infos, Products } from "@pc-builder/shared/part";

import { RecordReader } from "../core/reader";
import { MapContext, MapperSource, PartDraft } from "../core/types";
import { bearing, coolerSockets, dimensions, metal, number } from "../core/values";
import { basicInfo, highest, labelled, read } from "./helpers";

type FanSpec = NonNullable<PartDraft[Infos.FAN_SPEC]>;

/**
 * The fans are either several `Label : value` lines in one cell, or a key for each value.
 * Sizes: `2 x 120mm ARGB Fans`, `120 x 25mm ARGB Fan x 3`, `120 x 25 mm x 2pcs`.
 */
function fanSpec(record: RecordReader): FanSpec {
  const cell = read(record, "Fan");
  const lines = labelled(cell);
  const value = (key: string, ...labels: string[]) => {
    const text = read(record, key);
    return labels.map((label) => lines[label]).find(Boolean) ?? text;
  };
  const spec = value("Fan Dimensions", "spec", "dimensions") ?? cell;

  const front = spec?.match(/^(\d+)\s*x\s*(\d{3})\s*mm/);
  const thick = spec?.match(/(\d{3})\s*[x*]\s*(\d+)\s*mm/);
  const diameter = front?.[2] ?? thick?.[1];
  const count = front?.[1] ?? spec?.match(/[x*]\s*(\d+)\s*(?:PCS)?$/i)?.[1];
  const side = diameter ? Number(diameter) : undefined;
  const connector = value("Connector", "connector");

  return {
    form_factor: FormFactor.Fan.options.find((option) => option === diameter),
    width: side,
    length: side,
    height: thick ? Number(thick[2]) : undefined,
    count: count ? Number(count) : undefined,
    voltage: number(value("Rated Voltage", "voltage"), /V/),
    speed: highest(value("Fan Speed", "speed")),
    airflow: highest(value("Fan Air Flow", "air flow")),
    noise: highest(value("Noise Level", "noise level")),
    static_pressure: highest(value("Fan Air Pressure", "air pressure", "pressure")),
    bearing: bearing(value("Bearing Type", "bearing type")),
    connector: /\b4[\s-]Pin/i.test(connector ?? "") ? "4 pin" : undefined,
    rgb: /ARGB/.test(`${spec} ${connector}`) ? "3 pin 5V Addressable RGB" : undefined,
  };
}

function sockets(record: RecordReader, context: MapContext) {
  const text = read(record, "CPU Socket");
  for (const name of text?.match(/\b(?:939|754|Kaby Lake)\b/g) ?? []) {
    context.issue(Infos.CPU_BLOCK_SOCKET, "no matching socket", name);
  }
  return coolerSockets(text).map((socket) => ({ socket }));
}

/** The `Radiator & Block` cell fills the radiator, the pump and the cold plate. */
function liquidCooler(record: RecordReader, context: MapContext): PartDraft {
  const block = labelled(read(record, "Radiator & Block"));
  const fan = fanSpec(record);
  const [length, width, height] = dimensions(block.dimensions);
  const [pumpLength, pumpWidth, pumpHeight] = dimensions(block["pump dimension"]);
  // A radiator is named after its fans: 2 x 120 mm is a 240 one
  const size = String(Number(fan.form_factor) * Number(fan.count));

  return {
    part: Products.AIO,
    [Infos.FAN_SPEC]: fan,
    [Infos.RADIATOR_SPEC]: {
      form_factor: FormFactor.Radiator.options.find((option) => option === size),
      length,
      width,
      height,
      material: metal(block["radiator material"]),
    },
    [Infos.PUMP_SPEC]: { length: pumpLength, width: pumpWidth, height: pumpHeight },
    [Infos.CPU_BLOCK_SPEC]: { plate: metal(block["block material"]) },
    [Infos.CPU_BLOCK_SOCKET]: sockets(record, context),
  };
}

/** The whole cooler is saved as the radiator, whose height is the one to fit in a case. */
function airCooler(record: RecordReader, context: MapContext): PartDraft {
  const [length, width, height] = dimensions(read(record, "Dimensions (LxWxH)"));
  // `6 x Ø6mm Copper Direct Heat Pipes, Aluminum Fins`
  const fins = read(record, "Heat Sink Material")?.match(/\w+ Fins/)?.[0];
  return {
    part: Products.COOLER,
    [Infos.FAN_SPEC]: fanSpec(record),
    [Infos.RADIATOR_SPEC]: { length, width, height, material: metal(fins) },
    [Infos.CPU_BLOCK_SOCKET]: sockets(record, context),
  };
}

function caseFan(record: RecordReader): PartDraft {
  const [length, width, height] = dimensions(read(record, "Dimensions (LxWxH)"));
  const size = height ? { length, width, height } : {};
  return { part: Products.FAN, [Infos.FAN_SPEC]: { ...fanSpec(record), ...size } };
}

/** The page of the coolers also has the case fans and the air coolers. */
const Cooler: MapperSource = {
  file: "parts/gigabyte/aio.json",
  product: Products.AIO,
  map: (record, context) => {
    record.ignore(/^(Heat Sink (Dimensions|Weight)|Heat Pipe|Fan (Weight|Life|Control))/);
    record.ignore("Pump", "LCD Display", "Software", "Warranty", "MTTF", "Color", "Note");
    record.ignore("Rated Current", "Weight", "TDP", "Power Consumption");

    const basic = basicInfo(record);
    if (read(record, "Radiator & Block")) return { ...basic, ...liquidCooler(record, context) };
    if (read(record, "CPU Socket")) return { ...basic, ...airCooler(record, context) };
    return { ...basic, ...caseFan(record) };
  },
};

export default Cooler;

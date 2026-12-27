import { FormFactor } from "@pc-builder/shared/interface";
import { Infos, Products } from "@pc-builder/shared/part";

import { MapContext, MapperSource, PartDraft } from "../core/types";
import { metal, number } from "../core/values";
import { fanConnector, FanSpec, fanSpec } from "./fan-spec";
import { ignoreCommon, links, modelName, names, read, sides, sockets } from "./helpers";

type RadiatorSpec = NonNullable<PartDraft[Infos.RADIATOR_SPEC]>;
type PumpSpec = NonNullable<PartDraft[Infos.PUMP_SPEC]>;

/** The size of one item in `Pump:91mm*80mm*61mm;radiator:274mm*120mm*27mm;Fan:...`. */
const sizeOf = (item: string, text = "") =>
  text.match(new RegExp(`${item}\\s*:\\s*([^;]*)`, "i"))?.[1].trim();

function radiator(model: string, text: string | undefined, context: MapContext): RadiatorSpec {
  // `TW6 280 ARGB`, `TW2-240(601)`, `TX-360CG`
  const name = model.match(/(?<!\d)(120|140|240|280|360|420)(?!\d)/)?.[1];
  const form_factor = FormFactor.Radiator.options.find((option) => option === name);
  const [length, width, height] = sides(text)
    .map(({ value }) => value)
    .sort((a, b) => b - a);

  // The tanks make it up to 40 mm longer than its fans
  const longer = length - Number(form_factor);
  if (!form_factor || longer < 0 || longer > 50) {
    context.issue("radiator_spec", "not the size of this model", `${model}: ${text}`);
    return { form_factor };
  }
  return { form_factor, length, width, height };
}

function pump(text: string | undefined, context: MapContext): PumpSpec {
  const [length, width, height] = sides(text).map(({ value }) => value);
  if (height) return { length, width, height };
  // `59.5mm(H)*75mm(Φ)`
  const only = text?.match(/([\d.]+)\s*mm\s*\(H\)/)?.[1];
  if (text && !only) context.issue("pump_spec", "unknown size", text);
  return { height: only ? Number(only) : undefined };
}

/** The radiator tells how many fans there are when the page has the size of a single one. */
function fanCount({ form_factor, count }: FanSpec, radiatorSize?: string | null) {
  const fans = Number(radiatorSize) / Number(form_factor);
  return count ?? (Number.isInteger(fans) ? fans : undefined);
}

const AIO: MapperSource = {
  file: "parts/jonsbo/aio.json",
  product: Products.AIO,
  map: (record, context) => {
    const model = modelName(record.text("Model"));
    ignoreCommon(record);
    record.ignore(
      /^(?:Product type|Pump (?:Speed|Noise Level|Life Span)|Pipe size|MTTF|D-TDP|水泵速度|水泵噪音|冷排水道)$/i,
      // The screen on the pump
      /^(?:Screen .+|DPI|Input Power|Luminance|Refresh rate|System support|(?:Image|Video) Format)$/i
    );

    const size = read(record, /^Size$/i);
    const connector = read(record, /^Fan Connector$/i);
    const fans = fanSpec(
      {
        name: model,
        size: sizeOf("fan", size),
        speed: read(record, /^Fan Speed$/i),
        airflow: read(record, /^Fan Air Flow$/i),
        noise: read(record, /^Fan Noise Level$/i),
        pressure: read(record, /^Fan Air Pressure$/i),
        bearing: read(record, /^Fan Bearing$/i),
        connector,
      },
      context
    );
    const rad = radiator(model, sizeOf("radiator", size), context);
    const head = read(record, /^水泵扬程$/);

    return {
      ...names(model),
      ...links(record),
      [Infos.RADIATOR_SPEC]: { ...rad, material: metal(read(record, /^Radiator Material$/i)) },
      [Infos.FAN_SPEC]: { ...fans, count: fanCount(fans, rad.form_factor) },
      [Infos.PUMP_SPEC]: {
        ...pump(sizeOf("pump", size), context),
        voltage: number(read(record, /^Pump Wor[kd]ing Voltage$/i), /V/),
        wattage: number(read(record, /^Pump Power Consumption$/i), /W/),
        head_pressure: number(head, /M/),
        control_connector: fanConnector(read(record, /^Pump Connector$/i), context),
      },
      [Infos.CPU_BLOCK_SOCKET]: sockets(read(record, /^Platform support$/i), context),
    };
  },
};

export default AIO;

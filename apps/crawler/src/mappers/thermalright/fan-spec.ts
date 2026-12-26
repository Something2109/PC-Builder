import { FormFactor } from "@pc-builder/shared/interface";
import { Infos } from "@pc-builder/shared/part";

import { RecordReader } from "../core/reader";
import { MapContext, PartDraft } from "../core/types";
import { bearing, dimensions, highest, number } from "../core/values";
import { lights, size } from "./common";

export type FanSpec = NonNullable<PartDraft[Infos.FAN_SPEC]>;

const fanSize = (value?: number) =>
  FormFactor.Fan.options.find((option) => option === String(value));

/** One fan, or fans joined in one frame: `L360 x W120 x H25` holds three 120 mm ones. */
function frame(text: string | undefined, context: MapContext): FanSpec {
  const sides = Object.values(size(text));
  const [length, width, height] = (sides.length ? sides : dimensions(text)).sort((a, b) => b - a);
  if (!length) return {};

  const count = Math.round(length / width);
  if (count > 1) {
    context.issue("fan_spec", "size of the joined fans", text);
    return { form_factor: fanSize(width), height, count };
  }
  // `L124 mm x W120 mm`: with the plug of the next fan
  return { form_factor: fanSize(width) ?? fanSize(length), length, width, height };
}

/** The fan of a section of the page, or of the older pages without sections. */
export function fanSpec(
  record: RecordReader,
  prefix: string,
  context: MapContext,
  ...sizeNames: string[]
): FanSpec {
  const value = (...names: string[]) => record.text(...names.map((name) => prefix + name));
  const type = value("Bearing Type", "Bearing");
  if (type && !bearing(type)) context.issue("fan_spec.bearing", "no matching value", type);
  const pins = value("Connector", "Connector Type", "AConnector")?.match(/([34])\s*-?\s*pin/i)?.[1];
  record.ignore(new RegExp(`^${prefix}(?:Operating Voltage Range|Start-up Voltage|Rated Power)$`));
  record.ignore(new RegExp(`^${prefix}(?:Rated Current|RGB Light|Fan start)$`, "i"));

  return {
    ...frame(
      value("Fan Dimension", "Fan Dimensions", ...(prefix ? ["Dimension"] : sizeNames)),
      context
    ),
    voltage: number(value("Rated Voltage"), /V/),
    speed: highest(value("Rated Speed", "Fan Speed", "Fan Rated Speed")),
    airflow: highest(value("Air Flow", "Airflow", "Air volume")),
    noise: highest(value("Noise Level", "Sound Level", "Fan noise")),
    static_pressure: highest(value("Air Pressure")),
    bearing: bearing(type),
    connector: pins ? (`${pins} pin` as FanSpec["connector"]) : undefined,
    rgb: lights(record, prefix),
  };
}

/** The fans of a cooler: of two different ones only what they share is kept. */
export function coolerFans(record: RecordReader, context: MapContext): FanSpec {
  const [first, second] = ["Fan", "Fan 2"].flatMap((name) =>
    record.text(name) ? [fanSpec(record, `${name} - `, context) as Record<string, unknown>] : []
  );
  if (!first) return {};
  if (!second) return first;

  const names = Object.keys(first);
  const different = names.filter((name) => first[name] !== second[name]);
  if (different.length > 0) {
    const values = different.map((name) => `${name}: ${first[name]} / ${second[name]}`);
    context.issue("fan_spec", "two different fans", values.join(", "));
  }
  const shared = names.filter((name) => !different.includes(name));
  return { ...Object.fromEntries(shared.map((name) => [name, first[name]])), count: 2 };
}

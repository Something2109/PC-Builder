import { FormFactor } from "@pc-builder/shared/interface";
import { Infos } from "@pc-builder/shared/part";

import { RecordReader } from "../core/reader";
import { MapContext, PartDraft } from "../core/types";
import { bearing, dimensions, highest, number } from "../core/values";
import { read } from "./common";

type FanSpec = NonNullable<PartDraft[Infos.FAN_SPEC]>;

/** The fans of a box or of a liquid cooler, undefined without any. */
export function fanSpec(record: RecordReader, context: MapContext): FanSpec | undefined {
  const speed = read(record, "FAN SPEED");
  const sizes = read(record, "FAN DIMENSIONS", "FAN DIMENSION", "FAN SIZE");
  const type = read(record, "BEARING TYPE", "FAN BEARING");
  const airflow = read(record, "MAX. AIRFLOW", "AIRFLOW", "FAN AIRFLOW");
  const pressure = read(
    record,
    "MAX. AIR PRESSURE",
    "STATIC PRESSURE",
    "AIR PRESSURE",
    "FAN AIR PRESSURE",
    "FAN STATIC PRESSURE",
    "FAN PRESSURE",
    "FAN MAX. AIR PRESSURE"
  );
  const noise = read(
    record,
    "ACOUSTIC NOISE",
    "MAX. ACOUSTIC NOISE",
    "FAN NOISE LEVEL",
    "FAN NOISE",
    "NOISE LEVEL"
  );
  const pins = read(record, "CONNECTOR TYPE", "FAN CONNECTOR TYPE")?.match(/([34])\s*-?\s*pin/i);
  const rated = read(record, "RATED VOLTAGE");
  if (!speed && !sizes) return undefined;

  // The light shows in the connector of the fan, or in the cable which comes with it
  const cables = [
    read(record, "CONNECTOR TYPE", "FAN CONNECTOR TYPE"),
    read(record, "INCLUDED ACCESSORIES"),
  ].join("\n");

  if (type && !bearing(type)) context.issue("fan_spec.bearing", "no matching value", type);
  const [length, width, height] = dimensions(sizes).sort((a, b) => b - a);
  // The side with the plug of the next fan is a few mm longer
  const form_factor = [width, length]
    .map((side) => FormFactor.Fan.options.find((option) => option === String(side)))
    .find(Boolean);
  return {
    form_factor,
    length,
    width,
    height,
    voltage: number(rated, /V/),
    speed: highest(speed),
    airflow: highest(airflow),
    static_pressure: highest(pressure),
    noise: highest(noise),
    bearing: bearing(type),
    connector: pins ? (`${pins[1]} pin` as FanSpec["connector"]) : undefined,
    rgb: /3[\s-]*PIN ARGB/i.test(cables) ? "3 pin 5V Addressable RGB" : undefined,
  };
}

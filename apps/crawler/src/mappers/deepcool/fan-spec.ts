import { FormFactor, InternalConnectors } from "@pc-builder/shared/interface";
import { Infos } from "@pc-builder/shared/part";

import { RecordReader } from "../core/reader";
import { MapContext, PartDraft } from "../core/types";
import { bearing, number, numbers } from "../core/values";
import { read, size } from "./common";

type FanSpec = NonNullable<PartDraft[Infos.FAN_SPEC]>;

const SIZE = ["Fan Dimensions", "Fan Dimension", "Overall Dimensions", "Overall Dimension"];
const SPEED = ["Fan Speed", "Fan Speed (Performance Mode)"];

/** The highest number of `500~1850 RPM±10%`, `900±150-1800±10%RPM` or `≤28 dB(A)`. */
export function highest(text?: string): number | undefined {
  // The second line is the duty cycle under which the fan stops
  const values = numbers(
    text
      ?.split("\n")[0]
      .replace(/mm\s*H2O/gi, "")
      .replace(/[±+]\s*\d+(?:\.\d+)?\s*%?/g, " ")
  );
  return values.length > 0 ? Math.max(...values) : undefined;
}

export const pins = (text?: string) =>
  InternalConnectors.Fan.Connector.options.find(
    (option) => option[0] === text?.match(/\b(\d)\s*-?\s*pin/i)?.[1]
  );

/** The connector of the light: `3-pin(+5V-D-G)` or `4-pin(+12V-G-R-B)`. */
export function light(record: RecordReader): InternalConnectors.RGB | undefined {
  const type = read(record, "LED Type");
  const connector = read(record, "LED Connector");
  record.ignore(/^LED (?:Rated|Control)/);
  if (/12V/.test(connector ?? "")) return "4 pin 12V RGB";
  return /5V/.test(connector ?? "") || /addressable/i.test(type ?? "")
    ? "3 pin 5V Addressable RGB"
    : undefined;
}

/** The fan of a cooler or the one sold alone, without its light. */
export function fanSpec(record: RecordReader, context: MapContext): FanSpec {
  // The low-noise adapter, the quiet mode and the sound of the whole cooler
  record.ignore(/\(with LSP\)$|\(Quiet Mode\)$|^Overall Noise|^Noise level on the side$/i);
  record.ignore(/^(?:Fan )?(?:Rated Current|Power Input|Power Consumption|Motor)/i);
  record.ignore(
    /^(?:Fan )?(?:Operating|Start(?:ed|ing)) Voltage$|^PWM (?:Stop|Start) Duty Cycle$/i
  );

  // `140×140×25 mm / 120×120×25 mm`, or `900~1500 RPM | 1300 PWM`
  const two = / \/ /.test(read(record, ...SIZE) ?? "") || / \| /.test(read(record, ...SPEED) ?? "");
  if (two) {
    const fans = [read(record, ...SIZE), read(record, ...SPEED)].join("; ");
    context.issue("fan_spec", "two fans, the first one is kept", fans);
  }
  const value = (...keys: string[]) => {
    const text = read(record, ...keys);
    return two ? text?.split(/ [/|] /)[0] : text;
  };

  const sides = size(record, SIZE, "fan_spec", context, true);
  const bearingText = value("Bearing Type");
  const bearingName = bearing(bearingText);
  if (bearingText && !bearingName) {
    context.issue("fan_spec.bearing", "no matching value", bearingText);
  }

  return {
    form_factor: FormFactor.Fan.options.find((option) => option === String(sides.width)),
    ...sides,
    voltage: number(value("Fan Rated Voltage", "Rated Voltage"), /V/),
    speed: highest(value(...SPEED)),
    airflow: highest(
      value(
        "Fan Airflow",
        "Fan Air Flow",
        "Max. Air Flow",
        "MAX.Air Flow",
        "Fan Airflow (Performance Mode)"
      )
    ),
    // 1 mmAq is 1 mmH2O
    static_pressure: highest(value("Fan Air Pressure", "Fan Air Pressure (Performance Mode)")),
    noise: highest(
      value(
        "Fan Noise",
        "Fan Noise(50%/75%/100%RPM)",
        "Fan Noise Level",
        "Noise level in front",
        "Noise"
      )
    ),
    bearing: bearingName,
    connector: pins(value("Fan Connector", "Fan Connectors")),
  };
}

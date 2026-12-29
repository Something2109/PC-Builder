import { FormFactor, InternalConnectors } from "@pc-builder/shared/interface";
import { Infos, Products } from "@pc-builder/shared/part";

import { RecordReader } from "../core/reader";
import { MapContext, MapperSource } from "../core/types";
import { bearing, coolerSockets, dimensions, metal, number, numbers } from "../core/values";
import { basics, millimeters, parsed, withColors } from "./common";

const ARGB = "3 pin 5V Addressable RGB" as const;

/** `4 pin PWM`, `3-pin` */
const pins = (text?: string): InternalConnectors.Fan.Connector | undefined => {
  const count = text?.match(/\b([34])[\s-]*pin\b/i)?.[1];
  return InternalConnectors.Fan.Connector.options.find((option) => option === `${count} pin`);
};

const argb = (text?: string) => (/\bARGB\b/i.test(text ?? "") ? ARGB : undefined);

/** The control and the lighting cables share a cell: `5V ARGB 3-PIN Header`, `PWM 4-PIN Header`. */
function cables(lines: string[]) {
  return {
    control: lines.filter((line) => !argb(line)).map(pins)[0],
    rgb: argb(lines.join("\n")),
  };
}

function radiatorSize(record: RecordReader, name: string): FormFactor.Radiator | undefined {
  // Older pages only have the size in the model: `240R`, `C360`, `B120`
  const text = record.text("Radiator Size")?.match(/\d+/)?.[0] ?? name.match(/\d{3}/)?.[0];
  return FormFactor.Radiator.options.find((option) => String(option) === text);
}

function radiator(record: RecordReader, name: string) {
  const sizes = dimensions(millimeters(record.text("Radiator Dimensions (WxDxH)")));
  const [length, width, height] = sizes.sort((a, b) => b - a);
  return {
    form_factor: radiatorSize(record, name),
    length,
    width,
    height,
    material: metal(record.text("Radiator Material")),
  };
}

/** `95 x 95 x 83.53 mm`, or `Φ70x46 mm` for a round block. */
function block(text: string | undefined, context: MapContext) {
  const sides = dimensions(millimeters(text));
  const [width, length, height] = sides;
  if (sides.length === 3) return { width, length, height };
  if (sides.length === 2 && /^[ΦØ]/.test(text!)) return { width, length: width, height: length };
  if (text) context.issue("pump_spec.length", "unknown size", text);
  return {};
}

function sockets(record: RecordReader) {
  const text = [record.text("Intel Socket Support"), record.text("AMD Socket Support")].join("\n");
  // `SocketTR4` and `Socket TR4` are the same socket
  return coolerSockets(text.replace(/socket(?=TR)/gi, "Socket ")).map((socket) => ({ socket }));
}

const source: MapperSource = {
  file: "parts/msi/aio.json",
  product: Products.AIO,
  map(record, context) {
    const part = basics(record);
    const fan = cables(record.lines("Fan Connector"));
    const pump = cables(record.lines("Pump Connector"));
    const [width, length, height] = dimensions(millimeters(record.text("Fan Dimensions (WxDxH)")));

    const power = record.text("Power Connector");
    const bearingName = record.text("Fan Bearing");
    const flow = numbers(record.text("Fan Air Flow"));

    record.ignore(
      /life expectancy|rated current|accessories|cable length|tube material|^panel|^pwm mode$/i,
      "Interface Connector",
      "Fan Power Consumption",
      "Pump Speed",
      "Pump Noise Level",
      "RGB Connector"
    );

    return withColors({
      ...part,
      [Infos.CPU_BLOCK_SPEC]: {
        plate: metal(record.text("Cold Plate Material")),
        rgb: argb(record.text("Block Lighting")) ?? pump.rgb,
      },
      [Infos.CPU_BLOCK_SOCKET]: sockets(record),
      [Infos.FAN_SPEC]: {
        form_factor: FormFactor.Fan.options.find((option) => String(option) === String(width)),
        width,
        length,
        height,
        count: number(record.text("Number of Fans")),
        airflow: flow.length > 0 ? Math.max(...flow) : undefined,
        bearing: parsed(bearing(bearingName), bearingName, "fan_spec.bearing", context),
        connector: fan.control,
        rgb: argb(record.text("Fan Lighting")) ?? fan.rgb,
      },
      [Infos.PUMP_SPEC]: {
        ...block(record.text("Block Dimensions (WxDxH)"), context),
        // `3W (Max: 6W)`
        wattage: Math.max(...numbers(record.text("Pump Power Consumption"))),
        power_connector: parsed(
          power === "SATA" ? "SATA" : undefined,
          power,
          "pump_spec.power_connector",
          context
        ),
        control_connector: pump.control,
      },
      [Infos.RADIATOR_SPEC]: radiator(record, part.name),
    });
  },
};

export default source;

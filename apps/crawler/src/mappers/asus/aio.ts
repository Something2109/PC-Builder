import { FormFactor, InternalConnectors } from "@pc-builder/shared/interface";
import { Infos, Products } from "@pc-builder/shared/part";

import { RecordReader } from "../core/reader";
import { MapContext, MapperSource, PartDraft, RecordMapper } from "../core/types";
import {
  bearing as bearingName,
  coolerSockets,
  dimensions,
  metal,
  number,
  numbers,
} from "../core/values";
import { basics, parsed, tidy, unwrapped } from "./common";

type FanSpec = NonNullable<PartDraft[Infos.FAN_SPEC]>;
type RadiatorSpec = NonNullable<PartDraft[Infos.RADIATOR_SPEC]>;
type Sockets = NonNullable<PartDraft[Infos.CPU_BLOCK_SOCKET]>;

const ARGB: InternalConnectors.RGB = "3 pin 5V Addressable RGB";

const fanSize = (value?: number) =>
  FormFactor.Fan.options.find((option) => option === String(value));

/** The highest speed of `800 - 2,200 RPM +/- 10%`, `2200 +/- 300 RPM` or `0 ~ 3000 +/- 10%`. */
export function topSpeed(text?: string): number | undefined {
  const speeds = numbers(text?.split(/\+\/-|±|\(/)[0]);
  return speeds.length > 0 ? Math.max(...speeds) : undefined;
}

/** `Size: 3 x Fan Slots (120mm)- Speed: ...`: the text after each label, in the order of the cell. */
const labelled = (cell: string, label: string) =>
  cell
    .split(/-\s*(?=(?:Size|Dimension|Speed|Static Pressure|Air Flow|Noise|Control Mode) ?:)/)
    .filter((part) => part.startsWith(label))
    .map((part) => part.slice(part.indexOf(":") + 1).trim());

/** The page of the 120 mm version of some coolers also has the size of the 240 mm one. */
function ownSize<T>(values: T[], fits: (value: T) => boolean): T | undefined {
  return values.length > 1 ? values.find(fits) : values[0];
}

/** `360` in `ROG RYUO III 360 ARGB`. */
const modelSize = (name: string) =>
  FormFactor.Radiator.options.find((option) => name.match(/\b\d{3}\b/)?.[0] === option);

function radiator(cell: string, name: string, context: MapContext): RadiatorSpec {
  const form_factor = modelSize(name);
  if (!form_factor) context.issue("radiator_spec", "no size in the model name", name);
  const material = metal(cell.match(/Radiator Material:(.*?)Tube/)?.[1]);

  // The tanks make a radiator 15 to 40 mm longer than its fans
  const fits = ([length]: number[]) =>
    length > Number(form_factor) && length < Number(form_factor) + 50;
  const sizes = [...cell.matchAll(/Radiator Dimension:([\d. x]+mm)/g)].map(([, text]) =>
    dimensions(text).sort((a, b) => b - a)
  );
  const size = sizes.find(fits);
  if (!size) context.issue("radiator_spec", "not the size of this model", cell.slice(0, 80));
  const [length, width, height] = size ?? [];
  return { form_factor, length, width, height, material };
}

/** The fans of the cooler. */
function coolerFans(cell: string, note: string, name: string, context: MapContext): FanSpec {
  const value = (label: string) => labelled(cell, label)[0];
  const slots = labelled(cell, "Size").map((text) => {
    const [, count, size] = text.match(/(\d) x Fan Slots? \((\d+)mm\)/) ?? [];
    return { count: Number(count), size: Number(size) };
  });
  const total = Number(modelSize(name));
  const fits = ({ count, size }: (typeof slots)[number]) => count * size === total;
  const slot = ownSize(slots, fits);
  const agrees = slot !== undefined && fits(slot);
  if (slot && !agrees) {
    context.issue("fan_spec.count", "not the fans of this model", `${slot.count} x ${slot.size}`);
  }

  // Joined fans only have the size of the whole frame
  const [length, width, height] = dimensions(value("Dimension"));
  const single = length === slot?.size;
  if (!single) context.issue("fan_spec", "size of the joined fans", value("Dimension"));

  const argb = /\bARGB\b/.test(`${name} ${cell}`);
  return {
    form_factor: fanSize(slot?.size),
    count: agrees ? slot.count : undefined,
    ...(single ? { length, width, height } : { height }),
    speed: topSpeed(value("Speed")),
    static_pressure: number(value("Static Pressure")),
    airflow: number(value("Air Flow"), /CFM/),
    noise: number(value("Noise")),
    rgb: argb ? ARGB : /4-pin 12V RGB header.*RGB FAN/.test(note) ? "4 pin 12V RGB" : undefined,
  };
}

/** Some pages list the Intel sockets twice, and not the same ones. */
export function sockets(text: string, context: MapContext): Sockets {
  const lists = text
    .split(/(?=Intel:|AMD:)/)
    .filter((list) => list.trim())
    .map((list) => ({ intel: list.startsWith("Intel"), names: coolerSockets(list) }));
  const intel = lists.filter((list) => list.intel).map(({ names }) => names);
  const isShared = (name: string) => intel.every((names) => names.includes(name));
  const all = [...new Set(lists.flatMap(({ names }) => names))];

  const doubtful = all.filter((name) => name.startsWith("LGA") && !isShared(name));
  if (doubtful.length > 0) {
    context.issue(Infos.CPU_BLOCK_SOCKET, "in one of two lists only", doubtful.join());
  }
  if (intel.length === 0 && text) {
    context.issue(Infos.CPU_BLOCK_SOCKET, "the page has no Intel sockets", text);
  }
  return all.filter((name) => !doubtful.includes(name)).map((socket) => ({ socket }));
}

/** The fans sold alone are in the same file. */
function fan(record: RecordReader, name: string, context: MapContext): FanSpec {
  const [length, width, height] = dimensions(record.text("Fan Size"));
  const bearing = record.text("Fan Bearing");
  const voltage = record.text("Fan Operating Voltage");
  // `5V-13.2V` is what the fan accepts
  if (/V\s*-/.test(voltage ?? "")) context.issue("fan_spec.voltage", "range of voltages", voltage);
  record.ignore(/^Fan (?:Input Power|Starting Voltage|Input Current)$/);

  return {
    form_factor: fanSize(length),
    length,
    width,
    height,
    count: /Triple/.test(name) ? 3 : 1,
    voltage: voltage?.match(/^(\d+)V$/) ? number(voltage) : undefined,
    speed: topSpeed(record.text("Fan Speed")),
    airflow: number(record.text("Fan Airflow")),
    static_pressure: number(record.text("Fan Pressure")),
    noise: number(record.text("Fan Noise Level")),
    bearing: parsed(bearingName(bearing), bearing, "fan_spec.bearing", context),
    rgb: /\bARGB\b/.test(name) ? ARGB : undefined,
  };
}

const map: RecordMapper = (record, context) => {
  const block = tidy(record.text("Water Block"));
  const part = basics(record);
  record.ignore(
    /^(?:Special Features|Package Contents?|Accessor(?:y|ies)|Warranty|Weight|AURA Sync|Note)$/i
  );

  if (record.text("Fan Size")) {
    return { ...part, part: Products.FAN, [Infos.FAN_SPEC]: fan(record, part.name, context) };
  }
  // Thermal paste and fan hub
  if (!block) {
    record.ignore(/./);
    return null;
  }

  const note = tidy(record.text("Note"));
  const cpuBlock = {
    [Infos.CPU_BLOCK_SPEC]: {
      plate: metal(block.match(/Block Material \(CPU Plate\):\s*(\w+?)(?=Embedded|$)/)?.[1]),
      rgb: /3-pin ARGB header\(s\) to connect ARGB cable on AIO Cooler/.test(note)
        ? ARGB
        : undefined,
    },
    [Infos.CPU_BLOCK_SOCKET]: sockets(tidy(record.text("Compatibility")), context),
  };

  const radiatorCell = record.text("Radiator");
  const fanCell = record.text("Fan");
  // The water blocks sold alone have the same layout
  if (!radiatorCell || !fanCell) return { ...part, part: Products.CPU_BLOCK, ...cpuBlock };

  const pump = record.text("Pump")?.match(/Power:\s*(\d+)V DC(?:, ([\d.]+)W)?/);
  return {
    ...part,
    ...cpuBlock,
    [Infos.PUMP_SPEC]: pump && {
      voltage: Number(pump[1]),
      wattage: pump[2] ? Number(pump[2]) : undefined,
    },
    [Infos.RADIATOR_SPEC]: radiator(tidy(radiatorCell), part.name, context),
    [Infos.FAN_SPEC]: coolerFans(tidy(fanCell), note, part.name, context),
  };
};

/** The later crawl comes first: it has more coolers, and their newest specification. */
const sources: MapperSource[] = [
  { file: "asus-test/aio.json", product: Products.AIO, map, records: unwrapped },
  { file: "parts/odinapiasus/aio.json", product: Products.AIO, map },
];

export default sources;

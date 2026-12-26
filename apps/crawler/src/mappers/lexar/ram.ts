import { Infos, Products } from "@pc-builder/shared/part";

import { RecordReader } from "../core/reader";
import { MapContext, MapperSource } from "../core/types";
import { memoryType, ramFormFactor } from "../core/values";
import { readTitle } from "./title";

type Size = { capacity?: number; kit?: number };

type Variant = {
  speed?: number;
  latency?: number[];
  voltage?: number;
  size?: Size;
  /** Part number, given when two versions have the same speed. */
  code?: string;
};

/** `8GB / 16GB Kit (8GB*2)`, `32GB (2 x 16GB)`: every size, a kit counting all its modules. */
function readSizes(text = ""): Size[] {
  const items = [...text.matchAll(/(\d+)GB(?:\s*Kit)?\s*(?:\(([^)]*)(?:\)|$))?/g)];
  // Next to kits, a capacity alone is a single module
  const hasKits = items.some(([, , modules]) => modules);
  return items.map(([, capacity, modules]) => {
    const count = modules?.match(/GB\s*[x*]\s*(\d+)|(\d+)\s*x/);
    const kit = count ? Number(count[1] ?? count[2]) : hasKits ? 1 : undefined;
    return { capacity: Number(capacity), kit };
  });
}

/** The data rates of `4800MT/s15600MT/s1`, where the 1 is a footnote. */
function readSpeeds(text = ""): number[] {
  const matches = text.matchAll(/(\d{4})\s*(?:MT\/s|Mbps|MHz)/g);
  return [...new Set([...matches].map(([, speed]) => Number(speed)))];
}

/** Every `CL36-36-36-76` or `CL22`; a footnote can be glued: `CL32-38-38-762`. */
function readLatencies(text = ""): number[][] {
  return [...text.matchAll(/CL\s*(\d\d)(?:-(\d\d)-(\d\d)-(1\d\d|\d\d))?/g)].map((match) =>
    match.slice(1).filter(Boolean).map(Number)
  );
}

const readVoltages = (text = "") =>
  [...text.matchAll(/(\d(?:\.\d+)?)V/g)].map(([, voltage]) => Number(voltage));

/** Split `5600:1.25V 6000:1.35V` or `CL40 (4800MT/s) CL46 (5600MT/s)` by the known speeds. */
function splitBySpeed(text: string, speeds: number[]): Map<number, string> | undefined {
  const speed = `(${speeds.join("|")})`;
  const prefixes = [...text.matchAll(new RegExp(`${speed}(?:MT/s|MHz)?\\s*[:：]`, "g"))];
  if (prefixes.length > 0) {
    return new Map(
      prefixes.map((match, index) => [
        Number(match[1]),
        text.slice(match.index + match[0].length, prefixes[index + 1]?.index),
      ])
    );
  }
  const suffixes = [...text.matchAll(new RegExp(`([^()]+)\\(${speed}MT/s\\)`, "g"))];
  return suffixes.length > 0
    ? new Map(suffixes.map(([, value, name]) => [Number(name), value]))
    : undefined;
}

/**
 * The versions of each kit, under a line with its size:
 * `32GB Kit (2 x 16GB)`, `6000MT/s: CL26-36-36-68 /1.45V; CL28-36-36-68 /1.4V`.
 */
function readKits(record: RecordReader, context: MapContext): Variant[] {
  const lines = record.lines("CAS Latency & Voltage", "CAS Latency / Voltage");
  if (lines.length === 0) return [];
  const texts = lines.map((line) => line.replace(/）/g, ")"));
  const isSize = (line: string) => /^\d+GB/.test(line);
  // Read together, because a capacity alone is a single module only next to kits
  const sizes = readSizes(texts.filter(isSize).join("\n"));
  const variants = new Map<string, Variant>();
  let index = -1;

  for (const line of texts) {
    if (isSize(line)) {
      index++;
      continue;
    }
    const speed = Number(line.match(/^(\d{4})MT\/s/)?.[1]);
    const versions = [...line.matchAll(/((?:\d\d-\s*){3}\d{2,3})\s*\/?\s*(\d(?:\.\d+)?)V/g)];
    if (!speed || versions.length === 0) context.issue("ram_spec.latency", "not read", line);
    for (const [, timings, voltage] of speed ? versions : []) {
      const latency = timings.split("-").map(Number);
      const variant = { size: sizes[index], speed, latency, voltage: Number(voltage) };
      variants.set(JSON.stringify(variant), variant); // One page repeats a version
    }
  }

  record.ignore("Speed");
  for (const { capacity } of readSizes(record.text("Capacity"))) {
    if (!sizes.some((size) => size.capacity === capacity)) {
      context.issue("ram_spec.latency", "no version of this capacity", `${capacity}GB`);
    }
  }
  return [...variants.values()];
}

/** The sizes of each speed in `4800MT/s — 8GB/16GB`, `5600MT/s — 8GB/32GB Kit (16GBx2)`. */
function readSizesBySpeed(lines: string[]): Map<number, Size[]> | undefined {
  const items = lines.map((line) => line.match(/^(\d{4})MT\/s\s*[-–—:]\s*(.+)$/));
  if (items.length === 0 || items.some((item) => !item)) return undefined;
  const hasKits = readSizes(lines.join("\n")).some(({ kit }) => kit);
  return new Map(
    items.map((item) => [
      Number(item![1]),
      readSizes(item![2]).map((size) => ({ ...size, kit: size.kit ?? (hasKits ? 1 : undefined) })),
    ])
  );
}

const isSame = (a?: number[], b?: number[]) => a?.join() === b?.join();

/** The voltage of a latency in `1.35V(CL30-36-36-68 ) /1.3V(CL34-38-38-76)`. */
function readVoltageOf(text: string | undefined, latency: number[]) {
  const notes = [...(text ?? "").matchAll(/(\d(?:\.\d+)?)V\s*\((CL[\d-]+)/g)].map(
    ([, voltage, note]) => ({ voltage: Number(voltage), latency: readLatencies(note)[0] })
  );
  const matching = notes.find((note) => isSame(note.latency, latency));
  const voltages = readVoltages(text);
  return {
    voltage: voltages.length === 1 ? voltages[0] : matching?.voltage,
    isContradicting: notes.length > 0 && !matching,
  };
}

/** Texts such as `5600:CL36-36-36-76 6000:CL32-38-38-76`, with one or more versions per speed. */
function readLabelled(
  speeds: number[],
  texts: { speed?: string; voltage: string },
  latencies: Map<number, string>,
  context: MapContext
): Variant[] {
  const voltages = splitBySpeed(texts.voltage, speeds);
  // `6000MT/s1（LD5FU016G-R6000GDGA: CL34-38-38-76 ；LD5BU016G-R6000GDLA: CL30-36-36-68 ）`
  const pattern = /(LD\w+-R(\d{4})\w+)\s*[:：]\s*(CL[\d-]+)/g;
  const codes = [...(texts.speed ?? "").matchAll(pattern)].map(([, code, speed, latency]) => ({
    code,
    speed: Number(speed),
    latency: readLatencies(latency)[0],
  }));

  return speeds.flatMap((speed) =>
    readLatencies(latencies.get(speed)).map((latency) => {
      const voltageText = voltages ? voltages.get(speed) : texts.voltage;
      const { voltage, isContradicting } = readVoltageOf(voltageText, latency);
      if (isContradicting) {
        context.issue(
          "ram_spec.latency",
          "the latency and voltage texts disagree",
          `${speed}MT/s: CL${latency.join("-")}, ${voltageText?.trim()}`
        );
      }
      return {
        speed,
        latency: isContradicting ? undefined : latency,
        voltage,
        code: codes.find((item) => item.speed === speed && isSame(item.latency, latency))?.code,
      };
    })
  );
}

/** One variant for each speed, with its latency and voltage. */
function readVariants(record: RecordReader, context: MapContext): Variant[] {
  const latencyText = record.text("CAS Latency") ?? "";
  const speedText = record.text("Speed", "Performance") ?? latencyText;
  const voltageText = record.text("Voltage") ?? "";
  // With `JEDEC / XMP 2.0`, the lists follow the profiles and not the speeds
  const isByProfile = /JEDEC \/ XMP/.test(record.text("Standard") ?? "");

  const speeds = readSpeeds(speedText);
  if (speeds.length === 0) {
    context.issue("ram_spec.speed", "not given");
    return [{ latency: readLatencies(latencyText)[0], voltage: readVoltages(voltageText)[0] }];
  }

  const latencyBySpeed = splitBySpeed(latencyText, speeds);
  if (latencyBySpeed) {
    const texts = { speed: speedText, voltage: voltageText };
    return readLabelled(speeds, texts, latencyBySpeed, context);
  }

  // `3200Mbps/2666Mbps` with `CL22/CL19`: the lists have the same order
  const align = <T>(field: string, items: T[], text: string): (T | undefined)[] => {
    if (items.length <= 1) return speeds.map(() => items[0]);
    if (items.length === speeds.length && !isByProfile) return items;
    context.issue(`ram_spec.${field}`, "list not matched to the speeds", text);
    return speeds.map(() => undefined);
  };
  const latencies = align("latency", readLatencies(latencyText), latencyText);
  const voltages = align("voltage", readVoltages(voltageText), voltageText);
  return speeds.map((speed, index) => ({
    speed,
    latency: latencies[index],
    voltage: voltages[index],
  }));
}

/**
 * When a page lists capacities and speeds, it does not tell which pairs exist: the parts are the
 * capacities, with only the values shared by every speed.
 */
function sharedValues(variants: Variant[], context: MapContext): Variant {
  const shared = <K extends "speed" | "latency" | "voltage">(field: K): Variant[K] => {
    const values = variants.map((variant) => variant[field]);
    if (new Set(values.map(String)).size === 1) return values[0];
    context.issue(`ram_spec.${field}`, "list not matched to the capacities", values.join(" / "));
    return undefined;
  };
  return { speed: shared("speed"), latency: shared("latency"), voltage: shared("voltage") };
}

/** The versions with their size, when the page has the sizes apart from the latencies. */
function readSizedVariants(record: RecordReader, context: MapContext): Variant[] {
  const listed = readSizes(record.text("Capacity"));
  if (listed.length === 0) context.issue("ram_spec.capacity", "not given");
  const variants = readVariants(record, context);
  const bySpeed = readSizesBySpeed(record.lines("Capacity"));
  if (bySpeed) {
    return variants.flatMap((variant) =>
      (bySpeed.get(variant.speed ?? NaN) ?? []).map((size) => ({ ...variant, size }))
    );
  }

  const sizes: Size[] = listed.length > 0 ? listed : [{}];
  const isGrid = sizes.length > 1 && variants.length > 1;
  const shared = isGrid ? [sharedValues(variants, context)] : variants;
  return sizes.flatMap((size) => shared.map((variant) => ({ ...variant, size })));
}

const RAM: MapperSource = {
  file: "parts/lexar/ram.json",
  product: Products.RAM,
  map(record, context) {
    const url = record.text("url");
    const image_url = record.text("img");
    const fullTitle = readTitle(record.text("name"), url);
    if (!fullTitle) return null;

    const pins = record.text("Interface");
    const form_factor =
      ramFormFactor(fullTitle) ?? (/Desktop/.test(fullTitle) ? "DIMM" : undefined);
    if (form_factor === "DIMM" && !/\b288/.test(pins ?? "")) {
      context.issue("ram_spec.form_factor", "the pin count is not the one of a DIMM", pins);
    }

    const kits = readKits(record, context);
    const variants = kits.length > 0 ? kits : readSizedVariants(record, context);

    record.ignore(
      "Color",
      /^(?:Operating|Storage) Temperature/,
      /^(?:Dimension|Module Size)/,
      "Weight",
      "Standard",
      "Warranty",
      "Application"
    );

    // Each variant has its own speed instead of those of the title
    const title = fullTitle.replace(/ \d{4}\b/g, "");
    const model = title.replace(/ (?:Desktop|Laptop) Memory$/, "");
    const type = memoryType(record.text("Memory Type")) ?? memoryType(title);

    const nameOf = ({ size: { capacity, kit } = {}, speed }: Variant) =>
      [
        capacity && `${capacity}GB`,
        capacity && kit && `(${capacity / kit}GBx${kit})`,
        speed && `${speed}MT/s`,
      ]
        .filter(Boolean)
        .join(" ");
    const names = kits.map(nameOf);

    return variants.map((variant) => {
      const { size, speed, latency, voltage, code } = variant;
      const label = nameOf(variant);
      const cas = latency && `CL${latency[0]}`;
      // Versions of a kit can only differ by their latency
      const isRepeated = names.filter((name) => name === label).length > 1;
      return {
        name: [title, label, cas, code].filter(Boolean).join(" "),
        code_name: code ?? [model, label, isRepeated && cas].filter(Boolean).join(" "),
        series: title.match(/\b(?:ARES|THOR|HADES)\b/)?.[0],
        url,
        image_url,
        [Infos.RAM_SPEC]: {
          speed,
          capacity: size?.capacity,
          kit: size?.kit,
          voltage,
          latency,
          form_factor,
          interface: type,
        },
      };
    });
  },
};

export default RAM;

import { ExternalPorts, InternalConnectors } from "@pc-builder/shared/interface";
import { Infos, Products } from "@pc-builder/shared/part";

import { accessory } from "../core/accessory";
import { analogDisplayPort, powerConnector } from "../core/names";
import { RecordReader } from "../core/reader";
import { MapContext, MapperSource, PartDraft } from "../core/types";
import {
  dataRates,
  dimensions,
  displayPort,
  gigabytes,
  graphicMemoryType,
  hdmi,
  number,
} from "../core/values";
import { basicInfo, read } from "./helpers";

type Ports = NonNullable<PartDraft[Infos.GRAPHIC_CARD_PORT]>;

const { HDMI } = ExternalPorts.Display;

/**
 * `Boost: 1342 MHz / Base: 1241 MHz in OC mode`, `Base / Boost clock: 1002 / 1089 MHz`,
 * `OC mode: up to 1830 MHz`, or a single clock, which is the boost one. The clocks of the reference
 * card are between brackets, and the "game clock" of the Radeon cards has no column.
 */
function clocks(source: string | undefined, context: MapContext) {
  const text = source?.replace(/\([^)]*(?:reference|standard|std)[^)]*\)/gi, "") ?? "";
  const max = (pattern: RegExp) => {
    const values = [...text.matchAll(pattern)].map(([, value]) => Number(value));
    return values.length > 0 ? Math.max(...values) / 1000 : undefined;
  };

  const pair = text.match(/base\s*\/\s*boost\s*clock\s*:\s*(\d+)\s*\/\s*(\d+)\s*MHz/i);
  if (pair) {
    return { base_frequency: Number(pair[1]) / 1000, boost_frequency: Number(pair[2]) / 1000 };
  }
  const named = (name: string) =>
    max(new RegExp(`${name}(?: clock)?[*\\s]*:?\\s*(?:up to\\s*)?(\\d+)\\s*MHz`, "gi"));
  const base = named("base");
  const boost = named("boost") ?? (base ? undefined : max(/(\d+)\s*MHz/gi));
  if (base && boost && base > boost) {
    context.issue(Infos.GPU_PERF, "base clock above the boost clock", source);
    return undefined;
  }
  return { base_frequency: base, boost_frequency: boost };
}

/** The source gives data rates, except for HBM, whose real clock is half of the rate. */
function memorySpeed(text: string | undefined, type: string | undefined, context: MapContext) {
  if (!text) return undefined;
  if (/v\d\.\d/i.test(text)) {
    context.issue("gpu_memory.speed", "depends on the revision", text);
    return undefined;
  }
  const perPin = number(text, /Gbps\)/);
  if (perPin) return perPin * 1000;
  const speed = Math.max(0, ...dataRates(text));
  if (speed === 0) context.issue("gpu_memory.speed", "unknown speed", text);
  return type === "HBM" && speed <= 500 ? speed * 2 : speed || undefined;
}

/** `Dual 256MB`, `256 MB (128MB on board)`, `TurboCache to 1GB (On board 512MB GDDR5)`. */
function memorySize(text?: string) {
  const onBoard = text?.match(/on\s?board\s*(\d+\s*[MG]B)|(\d+\s*[MG]B)\s*on\s?board/i);
  const size = gigabytes(onBoard?.[1] ?? onBoard?.[2] ?? text)[0];
  return size && /^dual/i.test(text ?? "") ? size * 2 : size;
}

/** The total of both processors for `384x2 bit`, `2x256 bit` and `Dual 256 bit`. */
function busWidth(text: string | undefined, gpu: string, context: MapContext) {
  if (!text) return undefined;
  const product = text.match(/(\d+)\s*x\s*(\d+)\s*bit/i);
  if (product) return Number(product[1]) * Number(product[2]);
  const width = number(text, /bit/);
  if (width && /^dual/i.test(text)) {
    if (/^dual/i.test(gpu)) return width * 2;
    context.issue("gpu_memory.bus_width", "dual bus on a single processor", text);
    return undefined;
  }
  return width;
}

function memory(
  record: RecordReader,
  gpu: string,
  context: MapContext
): PartDraft[Infos.GPU_MEMORY] {
  const typeText = read(record, "Memory Type");
  const sizeText = read(record, "Memory Size");
  // Only the graphics chips are 32 bits wide: `DDR3 8Mx32` is GDDR3, as some of the pages tell.
  // No graphics card has DDR5: it is the GDDR5 of the `D5` versions
  const isGraphics = /^DDR(?:[23] \d+Mx32|5)$/i.test(typeText ?? "");
  const type = graphicMemoryType(isGraphics ? `G${typeText}` : (typeText ?? sizeText));
  if (typeText && !type) context.issue("gpu_memory.type", "no matching memory type", typeText);

  const bandwidth = read(record, "Memory Bandwidth (GB/sec)")?.match(/([\d.]+)\s*(TB|GB)\/s/i);
  return {
    type,
    speed: memorySpeed(read(record, "Memory Clock"), typeText, context),
    capacity: memorySize(sizeText),
    bandwidth: bandwidth && Number(bandwidth[1]) * (/TB/i.test(bandwidth[2]) ? 1024 : 1),
    bus_width: busWidth(read(record, "Memory Bus"), gpu, context),
  };
}

/** `L=260 W=111 H=40 mm` in any order and notation, else length x width x height. */
function cardSize(source: string | undefined, context: MapContext) {
  if (!source) return undefined;
  // Some water cooled cards list the size of every part
  const text = source.match(/^(?:graphics card|board)\s*:(.*)$/im)?.[1] ?? source;
  const side = (letter: string) => number(text.match(new RegExp(`\\b${letter}[\\s=]*\\d.*`))?.[0]);
  const size = { length: side("L"), width: side("W"), height: side("H") };
  if (size.length && size.width && size.height) return size;

  const [length, width, height] = dimensions(text);
  if (height) return { length, width, height };
  context.issue("graphic_card_spec", "unknown size", source);
  return undefined;
}

const WORDS: Record<string, number> = { one: 1, two: 2, six: 6 };

/** `8 Pin*1, 6 Pin*1`, or `400W (with two 6-pin external power connectors)` on the older pages. */
function powerInput(text: string | undefined, context: MapContext) {
  const groups = [
    ...(text ?? "").matchAll(/(?:(one|two|six)\s*)?(\d+\s*-?\s*pin)\s*(?:[*x]\s*(\d+))?/gi),
  ];
  if (groups.length === 0) return undefined;
  if (groups.length > 1) {
    context.issue("graphic_card_spec.power_connector", "mixed connectors", text);
    return undefined;
  }
  const [[, word, name, count]] = groups;
  return {
    power_connector: powerConnector(name, "pcie") as InternalConnectors.Power.GraphicCard,
    power_connector_count: Number(count ?? WORDS[word?.toLowerCase()] ?? 1),
  };
}

type Output = { name: string; mini: boolean; version?: string; count: number };

const OUTPUT =
  /(mini\s*)?(HDMI|Display\s?Port|DP|DV[ID]-[DI]|D-?Sub|USB\s?Type[\s-]?C)(?:[\s*-]*(\d\.\d[ab]?))?(\s*[*x]\s*(\d+)?)?(\s*\(\s*by (?:adapter|cable)\s*\))?/gi;

/** The connectors of the bracket: not those given by an adapter, nor the ones without a count. */
function outputs(text: string): Output[] {
  // `(Max Resolution: ...)`, sometimes not closed
  const clean = text.replace(/\((?!\s*by )[^)\n]*(?:\)|$)/gim, " ");
  return [...clean.matchAll(OUTPUT)].flatMap(([, mini, name, version, mark, count, adapter]) => {
    // The form of some GTX 400/500 pages lists every connector: `DVI-D*` is one the card lacks
    if (adapter || (mark && !count)) return [];
    const key = name.toUpperCase().replace(/^D(?:P|ISPLAY\s?PORT)$/, "DP");
    return { name: key, mini: !!mini, version, count: Number(count ?? 1) };
  });
}

/** Cards with a VR and a standard mode share the ports between them: keep the most of each. */
function mergeModes(modes: Output[][]): Output[] {
  const merged = new Map<string, Output>();
  for (const output of modes.flat()) {
    const existing = merged.get(output.name);
    if (existing) {
      existing.version ??= output.version;
      existing.count = Math.max(existing.count, output.count);
    } else merged.set(output.name, { ...output });
  }
  return [...merged.values()];
}

/** One row for each connector and version. */
function ports(text: string | undefined, context: MapContext): Ports {
  if (!text) return [];
  const [list, ...modes] = text.split(/\(?[*\s]*(?:standard|VR) mode\s*[:(]/i);
  const always = outputs(list);
  const found = always.length > 0 ? always : mergeModes(modes.map(outputs));

  return found.flatMap(({ name, mini, version, count }): Ports => {
    const missing = (reason: string) => {
      const label = [mini && "Mini", name, version, `x${count}`].filter(Boolean).join(" ");
      context.issue(Infos.GRAPHIC_CARD_PORT, reason, label);
      return [];
    };

    if (name === "HDMI") {
      const known = HDMI.Version.options.find((option) => option === version);
      if (!known) return missing("no version");
      const port = mini ? HDMI.toString(known, "Type C, Mini") : hdmi(known);
      return [{ type: "HDMI", name: port, count }];
    }
    if (name === "DP") {
      if (mini) return missing("no mini DisplayPort");
      const port = displayPort(version);
      return port ? [{ type: "DisplayPort", name: port, count }] : missing("no version");
    }
    // `DVD-D` is a typo of the site
    const analog = analogDisplayPort(name.replace("DVD", "DVI"));
    if (!analog) return missing("no matching port");
    return [{ type: analog === "VGA" ? "VGA" : "DVI", name: analog, count }];
  });
}

/**
 * The chips of the first PCI Express generation, whose pages only tell `PCI-E`: GeForce PCX (also
 * sold as FX 5300 Ultra), GeForce 6, Radeon X300 to X1950 and Radeon HD 2000.
 */
const FIRST_PCIE = /GeForce (?:PCX \d{4}|FX 5300|6\d{3})\b|Radeon (?:X\d{3,4}|HD 2\d{3})\b/i;

function pcieVersion(bus: string | undefined, gpu: string, context: MapContext) {
  const version = number(bus?.match(/PCI-E\s*\d.*/)?.[0]);
  if (!bus || version) return version;
  if (/^PCI-E$/i.test(bus.trim()) && FIRST_PCIE.test(gpu)) {
    context.issue("graphic_card_spec.pcie", "no PCIe version, taken from the chip", gpu);
    return 1;
  }
  context.issue("graphic_card_spec.pcie", "no PCIe version", bus);
  return undefined;
}

const IGNORED = [
  /^(CUDA® Cores|Stream Processors|RTX-OPS|Shader Clock|Process Technology)$/,
  /^(Digital|Analog) max resolution$/,
  /^(Multi-view|PCB Form|Form Factor|DirectX|OpenGL|Accessories|Note|Tools|Weight)$/,
  /^(SLI Support|Interface|RGB light|RGB fusion|NVIDIA Encoder \(NVENC\))$/,
  /^(Tube length|Radiator|Fan|Fitting type|Internal cable length|Package [Cc]ontent)$/,
  /^Supported (Rendering Formats|Technologies)$/,
];

const GraphicCard: MapperSource = {
  file: "parts/gigabyte/graphic_card.json",
  product: Products.GRAPHIC_CARD,
  map: (record, context) => {
    const gpu = read(record, "Graphics Processing");
    // SLI bridges, a riser cable and a front panel; then the external Thunderbolt boxes
    if (!gpu || read(record, "Graphics card")) {
      record.ignore(/./);
      if (gpu) return null;
      return accessory(basicInfo(record), { interface: read(record, "Interface") });
    }
    record.ignore(...IGNORED);

    const pcie = pcieVersion(read(record, "Card Bus"), gpu, context);

    const psu = read(record, "Recommended PSU");
    const power = read(record, "Power Connectors");
    if (power && !/pin/i.test(power)) {
      context.issue("graphic_card_spec.power_connector", "not a connector", power);
    }

    return {
      ...basicInfo(record),
      [Infos.GRAPHIC_CARD_SPEC]: {
        ...cardSize(read(record, "Card size"), context),
        pcie,
        minimum_psu: number(psu, /W/),
        ...powerInput(power ?? psu, context),
      },
      [Infos.GPU_PERF]: clocks(read(record, "Core Clock"), context),
      [Infos.GPU_MEMORY]: memory(record, gpu, context),
      [Infos.GRAPHIC_CARD_PORT]: ports(read(record, "Output", "I/O"), context),
    };
  },
};

export default GraphicCard;

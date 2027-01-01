import { Infos, Products } from "@pc-builder/shared/part";

import { RecordReader } from "../core/reader";
import { MapContext, MapperSource, PartDraft } from "../core/types";
import {
  dataRates,
  gigahertz,
  megabytes,
  megabytesPerSecond,
  memoryType,
  number,
  socket,
} from "../core/values";
import { amdLaunchDate, graphicFeatures, highest, wattage } from "./common";

/** Product IDs the source gives to two processors: they cannot identify either of them. */
const SHARED_IDS = new Set([
  "100-000000295",
  "100-000000296",
  "100-000000300",
  "100-000000474",
  "100-000000534",
  "100-000000541",
  "100-000000542",
  "100-000000543",
  "100-000000544",
  "100-000000545",
  "100-000000546",
  "100-000000560",
  "100-000000561",
  "100-000000562",
  "100-000000563",
  "100-000000564",
  "100-000000565",
  "100-000000617",
  "100-000000750",
  "100-000000751",
  "AD750KWOHJBOX",
  "HDZ565WFG2DGM",
  "YM3300C4T4MFG",
  "YM3500C4T4MFG",
  "YM3700C4T4MFG",
]);

/** The IDs of `100-000001314 (FP7r2) , 100-000001386 (FP7)` or `FP7:100-000000534 FP7r2: ...`. */
const productIds = (text?: string): string[] =>
  text?.match(/\b(?:\d+-\d+[A-Z]*|(?=[A-Z]*\d)[A-Z\d]{9,})\b/g) ?? [];

/** The new IDs are `100-` and 9 digits, a few have a digit too many. */
const isValidId = (id: string) => !id.includes("-") || /^100-\d{9}[A-Z]*$/.test(id);

/** `PRO A12-8800B` for `6th Gen AMD PRO A12-8800B APU`. */
const modelName = (name: string) =>
  name.replace(/^(?:\dth Gen )?(?:AMD )?/, "").replace(/ APU$/, "");

function codeName(record: RecordReader, name: string, context: MapContext): string {
  const cells = ["OPN", "Product ID Tray", "Product ID Boxed", "Product ID MPK"].map((key) =>
    productIds(record.text(key))
  );

  for (const ids of cells) {
    for (const id of ids.filter((id) => !isValidId(id))) {
      context.issue("part.code_name", "malformed product ID", id);
    }
    const [code, ...others] = ids.filter((id) => isValidId(id) && !SHARED_IDS.has(id));
    if (!code) continue;

    // One for each package of the processor
    if (others.length > 0) {
      context.issue("part.code_name", "other product IDs of the same part", others.join(", "));
    }
    return code;
  }

  const shared = cells.flat().filter((id) => SHARED_IDS.has(id));
  if (shared.length > 0) {
    context.issue("part.code_name", "product ID of two processors", shared.join(", "));
  }
  return modelName(name);
}

/** `Channel: 7/27/2017, OEM: 9/5/2016` has the date of the boxed processors first. */
function mapLaunchDate(record: RecordReader, context: MapContext) {
  const text = record.text("Launch Date");
  const channel = text?.match(/^Channel: ([\d/]+), (OEM: .+)$/);
  if (channel) context.issue("part.launch_date", "second launch date", channel[2]);

  const date = amdLaunchDate(channel?.[1] ?? text);
  if (text && !date) context.issue("part.launch_date", "unknown date", text);
  return date;
}

/** `FP6 (BGA)` is `FP6`; a processor made in several packages has them all: `FP7, FP7r2`. */
const mapSocket = (text?: string) =>
  text
    ?.replace(/\s*\(BGA\)/, "")
    .split(/\s*,\s*/)
    .map((name) => socket(name) ?? name)
    .join(", ");

/** `TSMC 5 nm` for `TSMC 5nm FinFET`, `32 nm` for `32nm SOI`: some pages leave out the transistor type. */
function lithography(text?: string) {
  const [, foundry = "", size] = text?.match(/^(TSMC )?(\d+)\s*nm\b/) ?? [];
  return size && `${foundry}${size} nm`;
}

/**
 * The generation or line without its market segment: `A-Series` for `A12-Series APU for Laptops`
 * and `PRO A-Series A12 APU for Desktops`, `Ryzen 7000 Series` for `Ryzen Threadripper PRO 7000
 * WX-Series`, `R-Series` for `R-Series SOC`.
 */
function seriesName(text?: string) {
  // A list of older processors of several lines
  if (!text) return undefined;
  return text
    .replace(/^Business Class - (?:AMD )?/, "")
    .replace(/^PRO A-Series (A\d+)/, "PRO $1-Series")
    .replace(/^(?:Dual|Quad)-Core (?=A\d)/, "")
    .replace(/^(Phenom X\d) .*-Core$/, "$1")
    .replace(/ for (?:Desktops|Laptops|AIOs)$/, "")
    .replace(/ (?:APU|SOC|Processors)\b/, "")
    .replace(/^(Ryzen Z\d)$/, "$1 Series")
    .replace(/ Black$/, " Black Edition")
    .replace(/^Ryzen (?:Threadripper )?(?:PRO )?(\d000) (?:WX-)?Series$/, "Ryzen $1 Series")
    .replace(/^EPYC Embedded ([79]00\d Series)$/, "EPYC $1")
    .replace(/^Athlon PRO (3000 Series)$/, "Athlon $1")
    .replace(/^(?:PRO )?A(?:4|6|8|10|12)-Series$/, "A-Series")
    .replace(/^FX \d+-Core Black Edition$/, "FX-Series")
    .replace(/^(Opteron|Phenom|Sempron) .+$/, "$1")
    .replace(/^Athlon (?:X4|II\b.*)$/, "Athlon");
}

/** `Radeon R7` for `R7`, `Radeon R7 Series` and `AMD Radeon R7 Graphics`. */
function graphicsName(text: string) {
  const model = text
    .replace(/^(?:AMD )?(?:Radeon )?(?:RX (?=Vega))?/, "")
    .replace(/ (?:Graphics|Series)$/, "");
  return `Radeon ${model}`;
}

function mapPerformance(record: RecordReader, context: MapContext) {
  const base = gigahertz(record.text("CPU Base Freq.", "Base Clock"))[0];
  const turboText = record.text("CPU Max Freq.", "Max. Boost Clock");
  let turbo: number | undefined = gigahertz(turboText)[0];
  if (base && turbo && turbo < base) {
    context.issue("cpu_performance.turbo_frequency", "lower than the base frequency", turboText);
    turbo = undefined;
  }

  const configurable = record.text("AMD Configurable TDP (cTDP)");
  return {
    base_frequency: base,
    turbo_frequency: turbo,
    tdp: wattage(record.text("TDP", "Default TDP") ?? configurable),
  };
}

/** The totals of the processor, checked against what one AMD core can have. */
function mapCache(record: RecordReader, cores: number | undefined, context: MapContext) {
  const read = (field: string, text: string | undefined, isPossible: (size: number) => boolean) => {
    const size = megabytes(text)[0];
    if (size === undefined || isPossible(size)) return size;
    context.issue(`processor_cache.${field}`, "impossible size for the number of cores", text);
    return undefined;
  };

  return {
    L1_cache: read("L1_cache", record.text("L1 Cache"), (size) => {
      const kilobytes = size * 1024;
      return kilobytes % 32 === 0 && (!cores || kilobytes / cores <= 128);
    }),
    L2_cache: read(
      "L2_cache",
      record.text("Total L2 Cache", "L2 Cache"),
      (size) => !cores || (size / cores >= 0.5 && size / cores <= 1)
    ),
    L3_cache: megabytes(record.text("Total L3 Cache", "L3 Cache"))[0],
  };
}

const CHANNEL_NAMES: Record<string, number> = { single: 1, dual: 2, quad: 4 };

function channelCount(record: RecordReader, context: MapContext) {
  const text = record.text("Memory Channels", "Memory Controller");
  const count = number(text) ?? CHANNEL_NAMES[text?.split(" ")[0].toLowerCase() ?? ""];
  if (!text || [1, 2, 4, 6, 8, 12].includes(count)) return count;
  context.issue("cpu_memory.channel_count", "impossible number of channels", text);
  return undefined;
}

/** `DDR4-2400`, `DDR4 - Up to 3200`, `DDR5 (FP7r2)`. */
function memoryItem(text: string) {
  const [, name, rate] = text.match(/^((?:LP)?DDR\d[LX]?)(?:\s*-\s*(?:Up to )?(\d+))?/) ?? [];
  return { text, name, rate: rate ? Number(rate) : undefined };
}

/**
 * One row for each DDR type. Its speed is written after the type, or in another key: one speed
 * for each type in the same order, else (a single type) the ones of several configurations.
 */
function mapMemory(record: RecordReader, context: MapContext) {
  const text = record.text("Memory Type", "System Memory Type");
  const speedText = record.text("System Memory Specification");
  const channel_count = channelCount(record, context);
  const bandwidths = megabytesPerSecond(record.text("Per Socket Mem BW"));

  if (!text || text === "Not Listed") {
    if (speedText || channel_count) {
      const value = [speedText, channel_count && `${channel_count} channels`];
      context.issue("cpu_memory.type", "memory without a type", value.filter(Boolean).join(", "));
    }
    return [];
  }

  const items = text.split(/\s*,\s*/).map(memoryItem);
  const speeds = dataRates(speedText).filter((speed) => {
    if (speed >= 800) return true;
    context.issue("cpu_memory.speed", "impossible speed", speedText);
    return false;
  });
  const isPaired = items.length > 1 && speeds.length === items.length;

  return items.flatMap((item, index) => {
    const type = memoryType(item.name);
    const speed = item.rate ?? (isPaired ? speeds[index] : highest(speeds.join(" ")));
    if (!type) {
      const value = speed && !item.rate ? `${item.text} ${speed} MT/s` : item.text;
      context.issue("cpu_memory.type", "memory type without a value in the schema", value);
      return [];
    }
    return {
      type,
      speed,
      channel_count,
      bandwidth: bandwidths.length > 0 ? Math.max(...bandwidths) / 1000 : undefined,
    };
  });
}

/** Only when the source names the graphics, a CPU without them has the same keys. */
function mapGraphics(record: RecordReader, context: MapContext): PartDraft {
  const model = record.text("GPU Brand", "Graphics Model");
  const units = record.text("GPU CU", "Graphics Core Count");
  const base = record.text("GPU Base");
  const boost = record.text("GPU Max", "Graphics Frequency");
  const technologies = record.text("Supported Technologies");

  if (!model || /^Discrete Graphics/.test(model)) {
    if (units || base || boost) {
      const value = [units && `${units} cores`, base, boost].filter(Boolean).join(", ");
      context.issue("gpu_spec.family", "integrated graphics without a name", value);
    }
    return {};
  }

  return {
    [Infos.GPU_SPEC]: { family: graphicsName(model), execution_unit: number(units) },
    [Infos.GPU_PERF]: { base_frequency: gigahertz(base)[0], boost_frequency: gigahertz(boost)[0] },
    [Infos.GPU_FEAT]: graphicFeatures(technologies),
  };
}

/** The servers have no family key, but their name and series tell it. */
function mapFamily(record: RecordReader, series: string | undefined) {
  const family = record.text("Family") ?? series?.match(/^(?:EPYC|Opteron)\b/)?.[0];
  return family === "AMD" ? undefined : family;
}

const CPU: MapperSource = {
  file: "parts/amd/cpu.json",
  product: Products.CPU,
  map(record, context) {
    const name = record.text("Name");
    if (!name) return null;
    // Listed again, with fewer details, under the product ID of the retail processor and an `S`
    if (/extended availability/i.test(record.text("Series") ?? "")) {
      record.ignore(/./);
      return null;
    }

    record.ignore(
      "Processor Type",
      "Socket Count",
      "Last Time Buy",
      "Recommended for new designs",
      "Junction Temp Range",
      "Max. Operating Temperature (Tjmax)",
      "Security Processor",
      "# of Displays",
      "Max Resolution (for single display)",
      "Display Interfaces",
      "HW Video Encode / Decode",
      "Ethernet",
      /^USB/,
      "SATA",
      "Low Speed Interfaces",
      "PCIe Lanes",
      "Gen4",
      "PCI Express Version",
      "Form Factor",
      "Unlocked for Overclocking",
      /^Thermal Solution/,
      "Recommended Cooler",
      "*OS Support",
      "AMD Ryzen AI",
      "All Core Boost Speed",
      "1kU Pricing",
      "AMD Infinity Guard",
      "Workload Affinity"
    );

    const series = record.text("Series");
    const total_cores = number(record.text("# of CPU Cores"));
    const performance = mapPerformance(record, context);
    const core = record.text("CPU Type");

    return {
      name,
      code_name: codeName(record, name, context),
      series: seriesName(series),
      launch_date: mapLaunchDate(record, context),
      [Infos.CPU_SPEC]: {
        family: mapFamily(record, series),
        socket: mapSocket(record.text("Infrastructure", "CPU Socket")),
        total_cores,
        total_threads: number(record.text("# of Threads")),
        lithography: lithography(record.text("Processor Technology for CPU Cores")),
      },
      [Infos.CPU_PERF]: performance,
      [Infos.CPU_CORES]: core
        ? [
            {
              name: core,
              count: total_cores,
              base_frequency: performance.base_frequency,
              turbo_frequency: performance.turbo_frequency,
            },
          ]
        : undefined,
      [Infos.CPU_MEMORY]: mapMemory(record, context),
      [Infos.PROCESSOR_CACHE]: mapCache(record, total_cores, context),
      ...mapGraphics(record, context),
    };
  },
};

export default CPU;

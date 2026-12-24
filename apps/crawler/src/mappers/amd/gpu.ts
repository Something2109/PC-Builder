import { Infos, Products } from "@pc-builder/shared/part";

import { RecordReader } from "../core/reader";
import { MapContext, MapperSource } from "../core/types";
import {
  dataRates,
  gigabytes,
  gigahertz,
  graphicMemoryType,
  megabytes,
  number,
} from "../core/values";
import { amdLaunchDate, directX, graphicFeatures, highest, wattage } from "./common";

/** `RX-7900-XTX` for `AMD Radeon RX 7900 XTX`, `FirePro-S7150-Active-Cooling`. */
const codeName = (name: string) =>
  name
    .replace(/[™®]/g, "")
    .replace(/^(?:AMD|ATI) /, "")
    .replace(/^Radeon (?=RX|R[579]|HD|Pro)/i, "")
    .replace(/^Pro /, "PRO ")
    .replace(/ Series GPU$/, "")
    .replace(/[()]/g, "")
    .replace(/\s+/g, "-");

/** The family of `Radeon R9|R7|R5` or `Radeon 600|500|400` is the one named by the series. */
function mapFamily(text?: string, series?: string) {
  const list = text?.match(/^(.*?)(\S+\|\S+)$/);
  if (!list) return text;
  const name = list[2].split("|").find((option) => series?.includes(option));
  return name && list[1] + name;
}

/** The letter lines (`FirePro S-series`, `WX x100` / `WX X100`) are not always written the same. */
const seriesName = (text?: string) =>
  text?.replace(/-series$/, "-Series").replace(/ WX X(?=\d)/, " WX x");

/** `4608 (2x2304)` is the total of the card. */
const firstTotal = (text?: string) => text?.replace(/\(.*/, "");

/**
 * The cards sold in two configurations (`512 / 640`) keep the higher one, which is the one the
 * other keys (texture units, clocks) describe.
 */
function configuration(record: RecordReader, key: string, field: string, context: MapContext) {
  const text = firstTotal(record.text(key));
  if (text?.includes(" / ")) context.issue(field, "two configurations, the higher is kept", text);
  return highest(text);
}

function mapSpec(record: RecordReader, series: string | undefined, context: MapContext) {
  const execution_unit = configuration(record, "Compute Units", "gpu_spec.execution_unit", context);
  let core_count = configuration(record, "Stream Processors", "gpu_spec.core_count", context);
  if (core_count && execution_unit && core_count % execution_unit !== 0) {
    context.issue("gpu_spec.core_count", "not a multiple of the compute units", core_count);
    core_count = undefined;
  }

  return {
    family: mapFamily(record.text("Family"), series),
    core_count,
    execution_unit,
    rops: number(record.text("ROPs")),
    tmus: configuration(record, "Texture Units", "gpu_spec.tmus", context),
    ray_tracing: number(record.text("Ray Accelerators")),
    tensor: number(record.text("AI Accelerators", "Matrix Cores")),
  };
}

function mapPerformance(record: RecordReader) {
  const base = gigahertz(record.text("Base Frequency"));
  const boost = gigahertz(record.text("Boost Frequency", "Peak Engine Clock"));
  return {
    base_frequency: base.length > 0 ? Math.max(...base) : undefined,
    boost_frequency: boost.length > 0 ? Math.max(...boost) : undefined,
    // The power of the whole board, the one of the chip alone when it is the only one
    tdp: wattage(
      record.text(
        "Typical Board Power (Desktop)",
        "Total Board Power (TBP)",
        "Typical Board Power (TBP)",
        "Thermal Design Power (TDP)",
        "TGP",
        "GPU Power"
      )
    ),
  };
}

/**
 * Every memory type of the cell must be saved or reported, but a card has a single one: of
 * `DDR3 / GDDR5` the faster, as the bandwidth of the page is the one of that version.
 */
function mapMemoryType(text: string | undefined, context: MapContext) {
  const types = (text?.split(" / ") ?? []).map((name) => ({ name, type: graphicMemoryType(name) }));
  const known = types.filter(({ type }) => type);
  const saved = known.find(({ type }) => type !== "DDR3") ?? known[0];
  for (const item of types.filter((item) => item !== saved)) {
    const reason = item.type ? "another version" : "memory type without a value in the schema";
    context.issue("gpu_memory.type", reason, item.name);
  }
  return saved?.type;
}

const near = (value: number, target: number) => Math.abs(value - target) / target <= 0.05;

/**
 * The data rate, checked against the bandwidth and the bus. The memory clock of the HBM cards is
 * half of their data rate or the data rate itself: only the bandwidth tells which one.
 */
function mapMemorySpeed(
  record: RecordReader,
  bandwidth: number | undefined,
  bus: number | undefined,
  context: MapContext
) {
  const rateText = record.text("Memory Speed");
  const clockText = record.text("Memory Clock");
  const expected = bandwidth && bus ? (bandwidth * 8000) / bus : undefined;

  if (rateText) {
    const rate = Math.max(...dataRates(rateText));
    if (!expected || near(rate, expected)) return rate;
    context.issue(
      "gpu_memory.speed",
      "does not match the bandwidth",
      `${rateText}, ${bus}-bit, ${bandwidth} GB/s`
    );
    return undefined;
  }

  const clock = dataRates(clockText)[0];
  if (!clock) return undefined;
  const rate = [clock, clock * 2].find((value) => expected && near(value, expected));
  if (!rate) context.issue("gpu_memory.speed", "clock without a known data rate", clockText);
  return rate;
}

function mapMemory(record: RecordReader, context: MapContext) {
  const bandwidthText = record.text("Memory Bandwidth", "Peak Memory Bandwidth");
  const bandwidth =
    number(bandwidthText, /GB\/s/) ?? (number(bandwidthText, /TB\/s/) ?? NaN) * 1000;
  const bus_width = number(record.text("Memory Interface"), /-?bit/);

  return {
    type: mapMemoryType(record.text("Memory Type", "Dedicated Memory Type"), context),
    speed: mapMemorySpeed(record, bandwidth || undefined, bus_width, context),
    capacity: gigabytes(record.text("Max Memory Size", "Dedicated Memory Size"))[0],
    bandwidth: bandwidth || undefined,
    bus_width,
  };
}

/** The JSON has lost the end of the versions: `2` was `2.0`. */
const version = (text?: string) => (text && /^\d$/.test(text) ? `${text}.0` : text);

function mapFeature(record: RecordReader) {
  const listed = graphicFeatures(record.text("Supported Technologies"));
  return {
    DirectX: directX(record.text("DirectX", "DirectX®")) ?? listed.DirectX,
    OpenGL: version(record.text("OpenGL", "OpenGL®")) ?? listed.OpenGL,
    OpenCL: version(record.text("OpenCL", "OpenCL™")) ?? listed.OpenCL,
    Vulkan: version(record.text("Vulkan", "Vulkan®")) ?? listed.Vulkan,
  };
}

const GPU: MapperSource = {
  file: "parts/amd/gpu.json",
  product: Products.GPU,
  map(record, context) {
    const name = record.text("Name")?.replace(/[™®]/g, "");
    // A synchronisation card for several graphic cards
    if (!name || /Synchronization Module/.test(name)) {
      record.ignore(/^/);
      return null;
    }

    record.ignore(
      "Board Type",
      "Form Factor",
      "GPU Form Factor",
      /^(?:Additional|External) Power Connector/,
      "Minimum PSU Recommendation",
      "Game Frequency",
      /^Peak (?:Pixel|Texture|Half|Single|Double|INT\d|Eight-bit|bfloat16|Infinity Fabric)/,
      "Max Performance",
      "Transistor Count",
      // Only tells that the cache of `Last Level Cache` exists
      "Infinity Cache",
      /^Infinity Fabric/,
      "RAS Support",
      /^Page (?:Retirement|Avoidance)$/,
      "SR-IOV",
      /^ROCm/,
      // The CPU part of the MI300A, sold as an accelerator
      /^AMD EPYC.* CPU Architecture$/,
      "CPU Cores",
      "CPU Peak Engine Clock",
      "GPU Architecture",
      "Lithography",
      "Hardware Raytracing",
      "Solid State Graphics (SSG)",
      "Effective Memory Bandwidth",
      "Memory ECC Support",
      /code$/,
      "HDMI 4K Support",
      "DisplayPort",
      "HDMI",
      /DVI$/,
      "VGA",
      "USB Type-C",
      "Other Display Outputs",
      "Display Configurations",
      "HDR Support",
      /^\d+K Support$/,
      /-bit Display Color Output$/,
      "3D Stereo Support",
      "Supported Rendering Formats",
      "Bus Type",
      "Cooling",
      "Length",
      "Slots",
      /^Board (?:Height|Length|Width)$/,
      "OS Support",
      // Both powers of a card are read, the one of the board is saved
      "GPU Power",
      "TGP"
    );

    const series = record.text("Series");
    const dateText = record.text("Launch Date");
    const launch_date = amdLaunchDate(dateText);
    if (dateText && !launch_date) context.issue("part.launch_date", "unknown date", dateText);

    return {
      name,
      code_name: codeName(name),
      series: seriesName(series),
      launch_date,
      [Infos.GPU_SPEC]: mapSpec(record, series, context),
      [Infos.GPU_PERF]: mapPerformance(record),
      [Infos.GPU_MEMORY]: mapMemory(record, context),
      [Infos.GPU_FEAT]: mapFeature(record),
      // The Infinity Cache is the L3 cache of the chip
      [Infos.PROCESSOR_CACHE]: {
        L3_cache: megabytes(
          record.text("AMD Infinity Cache Technology", "Last Level Cache (LLC)")
        )[0],
      },
    };
  },
};

export default GPU;

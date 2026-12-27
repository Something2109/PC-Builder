import { Infos, Products } from "@pc-builder/shared/part";

import { RecordReader } from "../core/reader";
import { MapContext, MapperSource, PartDraft } from "../core/types";
import { gigabytes, gigahertz, launchDate, number } from "../core/values";
import { cache } from "./cache";
import { memoryRows } from "./memory";
import { revisedSocket, sockets } from "./socket";
import { apiVersion, familyName, graphicsName, plainName, seriesName } from "./text";

/** Listed with the processors but not one: vision units, I/O processors, microcontrollers, cards. */
const NOT_A_CPU = /Movidius|Storage Processor|Microcontroller|Coprocessor/;

/** Processor numbers used by different products, told apart by the rest of the model name. */
const SHARED_NUMBERS = new Set(
  (
    "315 320 325 326 330 335 350 355 360 365 440 520 530 540 550 570 840 925 4410Y E6700 E6600 E6540 E6300 SU3500 " +
    "i5-8305G i7-8706G"
  )
    .toLowerCase()
    .split(" ")
);

/** Sold as a BGA and as a PGA processor, which the source lists in two records. */
const LISTED_PER_SOCKET = new Set(["i5-3230M", "i7-3632QM", "i5-3210M", "i7-3612QM"]);
/** What the names of these records end with: `(6M Cache, up to 3.20 GHz) BGA`. */
const PACKAGE_SUFFIX = / \([^()]*Cache[^()]*\) r?[BP]GA$/;

/** Join the two records, which only differ in the socket, as the source does for the others. */
export function joinSockets(records: Record<string, unknown>[]) {
  const first = new Map<unknown, Record<string, unknown>>();
  return records.flatMap((record) => {
    const processorNumber = record["Processor Number"] as string;
    if (!LISTED_PER_SOCKET.has(processorNumber)) return [record];

    const other = first.get(processorNumber);
    if (other) {
      other["Sockets Supported"] += ` | ${record["Sockets Supported"]}`;
      return [];
    }
    const joined = { ...record };
    first.set(processorNumber, joined);
    return [joined];
  });
}

/** Features, documents and platform details without a column. */
const IGNORED: (string | RegExp)[] = [
  // Yes/no and named technologies; the Intel keys with a column are read by their exact name
  /^Intel/,
  /^(?:Marketing|Servicing|Supply) Status|^Recommended Customer Price/,
  /^End of (?:Servicing Updates|Interactive Support) Date/,
  /^(?:Expected Discontinuance|Warranty Period|Description|Datasheet|Product Brief)/,
  /^(?:Additional Information|Included Items|Use Conditions|Vertical Segment|Embedded Options)/,
  /^(?:Shelf Life Duration|Floor Life Conditions|Product Tuning|Functional Safety|Bracket Height)/,
  /^(?:Package (?:Size|Carrier)|Processing Die Size|# of Processing Die Transistors)/,
  /^(?:Instruction Set|Physical Address Extensions|Execute Disable Bit|Secure (?:Key|Boot))/,
  /^(?:Enhanced Intel|Idle States|Thermal Monitoring|Mode-based Execute|Anti-Theft|Macrovision)/,
  /^(?:TJUNCTION|TCASE|DTS Max|Thermal Solution|VID Voltage Range|Extended Temperature)/,
  /^(?:Max|Minimum) Operating Temperature|^Operating Temperature Range/,
  /^(?:Bus Speed|FSB Parity|Supported FSBs|# of QPI Links|Max # of (?:UPI Links|DMI Lanes))/,
  /^(?:Direct Media Interface|Default Maximum Enclave|# of AVX-512|ECC Memory Supported)/,
  /^(?:Max CPU Configuration|Scalability|eDRAM|Maximum High Bandwidth Memory|High Priority)/,
  /^Low Priority Core/,
  /PCI(?:e| Express| Support)/,
  /^(?:USB|# of USB|UART|General Purpose IO|Interfaces Supported|MIPI|# of MIPI|Mobile Industry)/,
  /^(?:Integrated (?:LAN|IDE|Wireless|Intel)|Total # of SATA|Max # of SATA|4G WiMAX)/,
  /^(?:Baseband Functions|RF Transceiver|Protocol Stack)/,
  // Power and clocks of the other operating points
  /^(?:Configurable TDP|M(?:in|ax)imum Assured|Maximum Turbo Power|Scenario Design Power|All Core Turbo)/,
  // Video engines, screens and the NPU
  /^(?:Max Resolution|Max Refresh Rate|# of Displays|Graphics Output|4K Support|Device ID)/,
  /^(?:Graphics Video Max Memory|Graphics Memory|Multi-Format Codec|H\.26|AV1|VP9|Ray Tracing)/,
  /^(?:AI |NPU Name|Max Frequency|Sparsity Support|Windows Studio)/,
  /^(?:(?:Overall|GPU|NPU) Peak TOPS|GPU Lithography)/,
];

const frequency = (text?: string) => gigahertz(text)[0];

/** Has no column, but tells the level of an unnamed cache. */
const architecture = (text?: string) =>
  text?.replace(/^Products formerly /, "").replace(/^KABY LAKE$/, "Kaby Lake");

function codeName(written: string | undefined, model: string) {
  // `E3-1285V6` and `E3-1230Lv3` are the `E3-1285 v6` and `E3-1230L v3` of the model names
  const processorNumber = written?.replace(/ ?v(\d)$/i, " v$1");
  // Boxes with an Optane drive: `Core i5+8400 Processor (...) includes Optane Memory`
  const bundle = model.match(/i\d\+\w+/)?.[0];
  if (bundle) return bundle;

  const key = processorNumber?.toLowerCase();
  if (key && !SHARED_NUMBERS.has(key)) return processorNumber;
  return model
    .replace(/\b(?:Intel|Processor|supporting HT Technology)\b/gi, "")
    .replace("Core2", "Core 2")
    .replace(/\s+/g, " ")
    .replace(/ ,/g, ",")
    .trim();
}

type Clocks = { base_frequency?: number; turbo_frequency?: number };

function coreRows(record: RecordReader, clocks: Clocks, context: MapContext) {
  const rows = ["Performance-core", "Efficient-core", "Low Power Efficient-core"].map((name) => ({
    name,
    count: number(record.text(`# of ${name}s`)),
    base_frequency: frequency(record.text(`${name} Base Frequency`)),
    turbo_frequency: frequency(record.text(`${name} Max Turbo Frequency`)),
  }));

  const used = rows.filter(({ count }) => count);
  for (const { name, count, base_frequency, turbo_frequency } of rows) {
    if (!count && (base_frequency || turbo_frequency)) {
      context.issue("cpu_core_config", `clock without count of ${name}`, base_frequency);
    }
  }
  // With a single kind of cores, the clocks of the processor are theirs
  return used.length === 1
    ? used.map((row) => ({
        ...row,
        base_frequency: row.base_frequency ?? clocks.base_frequency,
        turbo_frequency: row.turbo_frequency ?? clocks.turbo_frequency,
      }))
    : used;
}

/** The API versions; "Yes" does not tell one. */
function graphicFeatures(record: RecordReader, context: MapContext) {
  const read = (field: string, ...keys: string[]) => {
    const text = record.text(...keys);
    const version = apiVersion(text);
    if (text && !version && text !== "No") {
      context.issue(`gpu_feature.${field}`, "support without version", text);
    }
    return version;
  };
  return {
    DirectX: read("DirectX", "DirectX* Support"),
    OpenGL: read("OpenGL", "OpenGL* Support"),
    OpenCL: read("OpenCL", "OpenCL* Support"),
  };
}

/**
 * The integrated graphics. Kaby Lake G also carries a Radeon chip, described by its own keys; the
 * tables hold one graphics unit, so that one is reported.
 */
function graphics(record: RecordReader, context: MapContext): PartDraft {
  const family = graphicsName(record.text("GPU Name‡", "GPU Nameâ€¡"));
  const spec = {
    family,
    core_count: number(record.text("Xe-cores")),
    execution_unit: number(record.text("Execution Units")) || undefined,
  };
  const performance = {
    base_frequency: frequency(record.text("Graphics Base Frequency")),
    boost_frequency: frequency(
      record.text("Graphics Max Dynamic Frequency", "Graphics Burst Frequency")
    ),
  };
  const features = graphicFeatures(record, context);

  const second = [
    "Graphics Name‡",
    "Compute Units",
    "Graphics Base Clock",
    "Graphics Max Dynamic Clock",
    "Vulkan* Support",
  ].flatMap((key) => record.text(key) ?? []);
  if (second.length > 0) {
    context.issue("gpu_spec", "second graphics unit of the package", second.join(", "));
  }

  if (!family) {
    const values = Object.entries({ ...spec, ...performance, ...features })
      .filter(([, value]) => value !== undefined)
      .map(([key, value]) => `${key} ${value}`);
    if (values.length > 0) {
      context.issue("gpu_spec.family", "graphics without a model name", values.join(", "));
    }
    return {};
  }
  return {
    [Infos.GPU_SPEC]: spec,
    [Infos.GPU_PERF]: performance,
    [Infos.GPU_FEAT]: features,
  };
}

const CPU: MapperSource = {
  file: "parts/arkintel/cpu.json",
  product: Products.CPU,
  records: (content) => joinSockets(content as Record<string, unknown>[]),

  map(record, context) {
    const collection = plainName(record.text("Product Collection"));
    const model = plainName(record.text("Model"))?.replace(PACKAGE_SUFFIX, "");
    if (!model || NOT_A_CPU.test(`${collection} ${model}`)) {
      record.ignore(/./);
      return null;
    }

    const codename = architecture(record.text("Code Name"));
    const socketName = revisedSocket(
      sockets(record.text("Sockets Supported"), context),
      codename,
      collection
    );
    const launch = record.text("Launch Date");
    const launch_date = launchDate(launch);
    if (launch && !launch_date) context.issue("launch_date", "unknown date", launch);

    const clocks = {
      base_frequency: frequency(
        record.text("Processor Base Frequency", "Performance-core Base Frequency")
      ),
      turbo_frequency: frequency(record.text("Max Turbo Frequency", "Burst Frequency")),
    };
    const cores = coreRows(record, clocks, context);
    const packagePower = record.text("Description")?.match(/^\d+W (?=Package TDP)/)?.[0];

    const draft: PartDraft = {
      name: model,
      code_name: codeName(record.text("Processor Number"), model),
      series: seriesName(collection),
      launch_date,
      url: record.text("url"),
      [Infos.CPU_SPEC]: {
        family: familyName(model),
        socket: socketName,
        total_cores:
          number(record.text("Total Cores", "Physical Core Count")) ??
          (cores.reduce((sum, { count }) => sum + (count ?? 0), 0) || undefined),
        total_threads: number(record.text("Total Threads")),
        // The newest processors have one for each tile
        lithography: record.text("Lithography", "CPU Lithography"),
      },
      [Infos.CPU_PERF]: {
        ...clocks,
        tdp: number(record.text("TDP", "Processor Base Power") ?? packagePower),
      },
      [Infos.CPU_CORES]: cores,
      [Infos.CPU_MEMORY]: memoryRows(
        record.text("Memory Types"),
        {
          capacity: gigabytes(record.text("Max Memory Size (dependent on memory type)"))[0],
          channels: number(record.text("Max # of Memory Channels")),
          bandwidth: number(record.text("Max Memory Bandwidth")),
          speed: number(record.text("Maximum Memory Speed")),
        },
        context
      ),
      [Infos.PROCESSOR_CACHE]: cache(
        record.text("Cache"),
        record.text("Total L2 Cache"),
        codename,
        record.text("Model"),
        context
      ),
      ...graphics(record, context),
    };

    record.ignore(...IGNORED);
    return draft;
  },
};

export default CPU;

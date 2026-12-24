import { Infos, Products } from "@pc-builder/shared/part";

import { RecordReader } from "../core/reader";
import { MapContext, MapperSource } from "../core/types";
import { dataRates, memoryType, numbers } from "../core/values";
import { readUrl } from "./url";

/** The id of the "Desktop Memory (U-DIMM/CU-DIMM)" category of the website. */
const DESKTOP_CATEGORY = "165";

/**
 * The series behind the id in the URL, as named by the menu of the website.
 * 359 is "Special Editions", which is not a product line.
 */
const SERIES: Record<string, string> = {
  "166": "Trident Z RGB",
  "167": "Trident Z RGB (For AMD)",
  "168": "Trident Z",
  "169": "Sniper X",
  "170": "Flare X",
  "171": "FORTIS",
  "172": "Ripjaws 4",
  "173": "TridentX",
  "174": "RipjawsZ",
  "175": "Ripjaws",
  "176": "RipjawsX",
  "177": "Aegis",
  "178": "Ares",
  "179": "ECO",
  "180": "Performance",
  "181": "PI",
  "182": "Sniper",
  "183": "Trident",
  "184": "Ripjaws V",
  "185": "Aegis",
  "186": "Value",
  "296": "Trident Z RGB DC",
  "299": "Trident Z Royal",
  "320": "Trident Z Royal Collector Edition",
  "326": "Trident Z Neo",
  "362": "Trident Z Royal Elite",
  "371": "Trident Z5",
  "374": "Trident Z5 RGB",
  "377": "Ripjaws S5",
  "390": "Trident Z5 Neo RGB",
  "393": "Trident Z5 Neo",
  "396": "Flare X5",
  "418": "Trident Z5 Royal",
  "421": "Ripjaws M5 RGB",
  "425": "Trident Z5 Royal Neo",
  "428": "Ripjaws M5 Neo RGB",
};

/** Single, Dual, Triple, Quad; the last digit is the number of such sets. */
const KIT_CODES: Record<string, number> = { S: 1, D: 2, T: 3, Q: 4, T2: 6, Q2: 8 };

type Decoded = {
  speed: number;
  /** The first timings: CL, and tRCD for DDR5. */
  latency: number[];
  kit: number;
  capacity: number;
};

/**
 * The specifications written in a part number:
 * - `F5-5200J3636C16GX2-TZ5RK`: 5200 MT/s, 36-36, 2 modules of 16 GB
 * - `F4-3600C16Q-64GTEGC`, `F3-10666CL9D-8GBXL`: speed, CL, kit code, capacity of the kit
 * - `F2-5400PHU2-2GBNT`: speed, number of modules, capacity of the kit
 */
export function decodePartNumber(code: string): Decoded | undefined {
  const ddr5 = code.match(/^F5-(\d{4})[A-Z](\d\d)(\d\d)[A-Z](\d+)G[XA](\d)-/);
  if (ddr5) {
    const [speed, cl, trcd, module, kit] = ddr5.slice(1).map(Number);
    return { speed, latency: [cl, trcd], kit, capacity: module * kit };
  }

  const older = code.match(/^F([1-4])-(\d+)(?:CL?(\d+)([SDTQ]2?)|PHU(\d))-(\d+)G/);
  if (!older) return undefined;
  const [, generation, value, cl, kitCode, modules, capacity] = older;
  // Until early DDR3, the number is the bandwidth of the module in MB/s: 8 bytes per transfer
  const isBandwidth = Number(generation) < 3 || (generation === "3" && Number(value) >= 8000);
  return {
    speed: isBandwidth ? Number(value) / 8 : Number(value),
    latency: cl ? [Number(cl)] : [],
    kit: modules ? Number(modules) : KIT_CODES[kitCode],
    capacity: Number(capacity),
  };
}

type Spec = {
  speed?: number;
  latency?: number[];
  capacity?: number;
  kit?: number;
  voltage?: number;
};

function readSpec(record: RecordReader, context: MapContext): Spec {
  // `32GB (16GBx2)`
  const [capacity, , kit] = numbers(record.text("Capacity"));
  const voltageText = record.text("Tested Voltage (XMP/EXPO)");
  const voltages = numbers(voltageText);
  if (voltages.length > 1) context.issue("ram_spec.voltage", "range of voltages", voltageText);
  return {
    speed: dataRates(record.text("Tested Speed (XMP/EXPO)"))[0],
    latency: record
      .text("Tested Latency (XMP/EXPO)")
      ?.match(/[\d.]+/g)
      ?.map(Number),
    capacity,
    kit,
    voltage: voltages.length === 1 ? voltages[0] : undefined,
  };
}

/** Drop the values of the page that contradict the part number: one of the two is wrong. */
function crossCheck(code: string, spec: Spec, context: MapContext): Spec {
  const decoded = decodePartNumber(code);
  if (!decoded) {
    context.issue("code_name", "unknown part number format", code);
    return spec;
  }

  const wrong = new Set<keyof Spec>();
  // 10600 and 10666 MB/s are both 1333 MT/s
  if (spec.speed && Math.abs(decoded.speed / spec.speed - 1) > 0.015) wrong.add("speed");
  if (decoded.latency.some((value, index) => value !== spec.latency?.[index])) wrong.add("latency");
  if (decoded.capacity !== spec.capacity) wrong.add("capacity");
  if (decoded.kit !== spec.kit) wrong.add("kit");
  // The page has the specifications of another kit
  if (wrong.has("speed") && wrong.has("latency") && wrong.has("capacity")) wrong.add("voltage");

  const result = { ...spec };
  for (const field of wrong) {
    context.issue(`ram_spec.${field}`, "does not match the part number", `${spec[field]}, ${code}`);
    delete result[field];
  }
  return result;
}

const RAM: MapperSource = {
  file: "parts/gskill/ram.json",
  product: Products.RAM,
  map(record, context) {
    const page = readUrl(record);
    if (!page) return null;

    // `...GX2-TZ5RK-...GA2-TZ5RK`: one kit under two part numbers, only the X or A differs
    const [code, ...others] = page.slug.split(/-(?=F\d-)/).map((part) => part.replace(/-EOL$/, ""));
    for (const other of others) {
      context.issue("code_name", "second part number of the same kit", other);
    }

    const spec = crossCheck(code, readSpec(record, context), context);
    const type = record.text("Memory Type");
    const series = SERIES[page.seriesId];

    record.ignore(
      "Multi-Channel Kit",
      "Registered/Unbuffered",
      "Error Checking (ECC)",
      "SPD Speed (Default)",
      "SPD Voltage (Default)",
      "Fan Included",
      "Warranty",
      "Features",
      "Additional Notes"
    );

    return {
      name: [
        series,
        type,
        spec.capacity && spec.kit && record.text("Capacity"),
        spec.speed && `${spec.speed}MT/s`,
        spec.latency && `CL${spec.latency[0]}`,
        code,
      ]
        .filter(Boolean)
        .join(" "),
      code_name: code,
      series,
      url: page.url,
      image_url: record.text("img"),
      [Infos.RAM_SPEC]: {
        ...spec,
        form_factor: page.categoryId === DESKTOP_CATEGORY ? "DIMM" : undefined,
        interface: memoryType(type),
      },
    };
  },
};

export default RAM;

/**
 * Parsers shared by the brands, so that the same thing is always saved the same way
 * (the compatibility rules compare sockets, form factors... as plain strings).
 * They return undefined, or an empty list, for a text they do not understand.
 */
import {
  ExternalPorts,
  FormFactor,
  InternalConnectors,
  Material,
} from "@pc-builder/shared/interface";
import { Bearing } from "@pc-builder/shared/part/info/FanSpec";
import { Efficiency, Modular } from "@pc-builder/shared/part/info/PSUSpec";

const NUMBER = String.raw`\d+(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?|\.\d+`;

const toNumber = (text: string) => Number(text.replace(/,/g, ""));

/** Every number of the text; `1,200` is one number. */
export function numbers(text?: string): number[] {
  return [...(text ?? "").matchAll(new RegExp(NUMBER, "g"))].map(([match]) => toNumber(match));
}

/** The highest number of `600~1800RPM`, `2400 RPM±10% (MAX)` or `71.5*3 CFM`. */
export function highest(text?: string): number | undefined {
  const values = numbers(
    text
      ?.normalize("NFKC")
      .replace(/±\s*\d+\s*(?:%|RPM)?/gi, " ")
      .replace(/\d*%.*$/, " ")
      .replace(/[*x×]\s*\d+(?=\D*$)/i, " ")
      .replace(/H\s*2\s*[O0]/gi, " ")
  );
  return values.length > 0 ? Math.max(...values) : undefined;
}

/** The first number of the text, or the first one followed by the unit when given. */
export function number(text?: string, unit?: RegExp): number | undefined {
  if (!text) return undefined;
  if (!unit) return numbers(text)[0];
  const match = text.match(new RegExp(`(${NUMBER})\\s*(?:${unit.source})`, "i"));
  return match ? toNumber(match[1]) : undefined;
}

function scaled(text: string | undefined, ratios: Record<string, number>): number[] {
  const units = Object.keys(ratios).join("|");
  const pattern = new RegExp(`(${NUMBER})\\s*(${units})(?![a-z])`, "gi");
  return [...(text ?? "").matchAll(pattern)].map(([, value, unit]) =>
    // Avoid float noise such as 4.7 * 1000 / 1000
    Number((toNumber(value) * ratios[unit.toLowerCase()]).toFixed(6))
  );
}

/** Every frequency of the text in GHz. */
export const gigahertz = (text?: string) => scaled(text, { ghz: 1, mhz: 0.001 });

/** Every memory data rate of the text in MT/s, which the database stores as MHz. */
export const dataRates = (text?: string) =>
  scaled(text, { "mt/s": 1, mhz: 1, mbps: 1, "gt/s": 1000, gbps: 1000, ghz: 1000 });

/** Every capacity of the text in GB (1 TB = 1024 GB, like the units of the shared package). */
export const gigabytes = (text?: string) => scaled(text, { tb: 1024, gb: 1, mb: 1 / 1024 });

/** Every capacity of the text in MB, for caches. */
export const megabytes = (text?: string) => scaled(text, { gb: 1024, mb: 1, kb: 1 / 1024 });

/** Every transfer speed of the text in MB/s. */
export const megabytesPerSecond = (text?: string) => scaled(text, { "mb/s": 1, "gb/s": 1000 });

/** The capacity of a drive in GB: `1000GB` and `1TB` are both saved as 1024. */
export function driveCapacity(text?: string): number | undefined {
  const value = gigabytes(text)[0];
  return value && value % 1000 === 0 ? (value / 1000) * 1024 : value;
}

/** The sizes of `277 x 119 x 27 mm` in mm, in the order of the text. */
export function dimensions(text?: string): number[] {
  const size = `(?:[a-z]+\\s*[:=]?\\s*)?(${NUMBER})\\s*(?:\\([a-z]+\\)|[LWHD]\\b)?\\s*(mm|cm)?`;
  const match = text?.match(
    new RegExp(`${size}\\s*[x×*]\\s*${size}(?:\\s*[x×*]\\s*${size})?`, "i")
  );
  if (!match) return [];

  const values = [match[1], match[3], match[5]].filter(Boolean).map(toNumber);
  const unit =
    match[6] ??
    match[4] ??
    match[2] ??
    text!.slice(match.index! + match[0].length).match(/mm|cm/i)?.[0];
  return values.map((value) =>
    unit?.toLowerCase() === "cm" ? Number((value * 10).toFixed(3)) : value
  );
}

/** The launch date of `Q3'22`, `Q1 2021` or `12/13/2022` (month first), in UTC. */
export function launchDate(text?: string): Date | undefined {
  const quarter = text?.match(/Q([1-4])\s*['’ ]?\s*(\d{4}|\d{2})\b/i);
  if (quarter) {
    const year = Number(quarter[2]);
    const century = year >= 90 ? 1900 : 2000;
    return new Date(Date.UTC(year < 100 ? century + year : year, (Number(quarter[1]) - 1) * 3, 1));
  }

  const date = text?.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (date) return new Date(Date.UTC(Number(date[3]), Number(date[1]) - 1, Number(date[2])));

  const year = text?.match(/^(\d{4})$/);
  return year ? new Date(Date.UTC(Number(year[1]), 0, 1)) : undefined;
}

/** `FCLGA1700`, `Socket LGA 1700` and `LGA1700` are all `LGA1700`; `Socket AM5` is `AM5`. */
export function socket(text?: string): string | undefined {
  if (!text) return undefined;
  const intel = text.match(/\b(?:FC|P|PL|SVLC)?LGA[\s-]*(\d{3,4}(?:-v?\d\b)?)/i);
  if (intel) return `LGA${intel[1].toLowerCase().replace("-v", "-")}`;
  const amd = text.match(/\b(s?TRX?\d+|sWRX\d+|SP\d+|AM\d\+?|FM\d\+?)(?![\w+])/i);
  if (!amd) return undefined;
  const name = amd[1].toUpperCase();
  if (name.startsWith("AM") || name.startsWith("FM") || name.startsWith("SP")) return name;
  return name.replace(/^S?(TRX?|WRX)/, "s$1");
}

/** The sockets behind the shorthands of the cooler makers. */
const SOCKET_GROUPS: Record<string, string[]> = {
  // Both have the same mount, only the processors differ
  "2011": ["LGA2011", "LGA2011-3"],
  "115x": ["LGA1150", "LGA1151", "LGA1155", "LGA1156"],
  "20xx": ["LGA2011", "LGA2011-3", "LGA2066"],
  "2011-v3": ["LGA2011-3"],
};

/** Every socket a cooler supports, out of texts such as `LGA 1851/1700/115x, AM5, AM4`. */
export function coolerSockets(text?: string): string[] {
  const pattern =
    /\b(?:LGA)?[\s-]*(115x|20xx|2011-v?3|775|1150|1151|1155|1156|1200|1366|1356|1700|1851|2011|2066|3647|4189|4677)(?!\d)|\b(s?TRX?\d+|sWRX\d+|SP\d+|[AF]M\d\+?)(?![\w+])/gi;
  const result = [...(text ?? "").matchAll(pattern)].flatMap(([, intel, amd]) => {
    if (intel) return SOCKET_GROUPS[intel.toLowerCase()] ?? [`LGA${intel}`];
    return socket(amd) ?? [];
  });
  return [...new Set(result)];
}

/** Every mainboard form factor in the text, without repeats. */
export function mainboardFormFactors(text?: string): FormFactor.Mainboard[] {
  const names: Record<string, FormFactor.Mainboard> = {
    pico: "Pico-ITX",
    miniitx: "Mini-ITX",
    itx: "Mini-ITX",
    miniatx: "Mini-ATX",
    microatx: "microATX",
    matx: "microATX",
    uatx: "microATX",
    eatx: "EATX",
    extendedatx: "EATX",
    atx: "ATX",
  };
  const pattern =
    /(pico)[\s-]*itx|(mini[\s-]*itx|itx|mini[\s-]*atx|micro[\s-]*atx|m-?atx|[uµ]-?atx|e-?atx|extended[\s-]*atx|atx)/gi;
  const result = [...(text ?? "").matchAll(pattern)].map(
    ([match, pico]) =>
      names[pico ? "pico" : match.toLowerCase().replace("µ", "u").replace(/[\s-]/g, "")]
  );
  return [...new Set(result.filter(Boolean))];
}

/** `80 PLUS Gold`; a plain `80 PLUS` / `80 PLUS White` is `80 Plus`. */
export function efficiency(text?: string): Efficiency | undefined {
  const tier = text?.match(/bronze|silver|gold|platinum|titanium/i)?.[0].toLowerCase();
  if (tier) {
    return Efficiency.options.find((option) => option.toLowerCase().endsWith(tier));
  }
  return /80\s*\+|80\s*plus/i.test(text ?? "") ? "80 Plus" : undefined;
}

/** `GDDR6X` in `16GB GDDR6X`. */
export function graphicMemoryType(text?: string): InternalConnectors.SGRAM | undefined {
  const name = text?.match(/HBM(?:\dE?)?|(?<!LP)G?DDR\d[XW]?/i)?.[0].toUpperCase();
  // `DDR 16Mx16`, the first generation
  if (!name && /\bDDR(?![\w-])/i.test(text ?? "")) return "DDR SGRAM";
  return InternalConnectors.SGRAM.options.find((option) => option === name);
}

/** `DDR5` in `DDR5 UDIMM`, `LPDDR4X` in `LPDDR4x-4267`. */
export function memoryType(text?: string): InternalConnectors.RAM | undefined {
  const name = text?.match(/LPDDR\dX?|(?:LP)?DDR\d?/i)?.[0].toUpperCase();
  return InternalConnectors.RAM.options.find(
    (option) => option === (name === "DDR" ? "DDR1" : name)
  );
}

type UsbGeneration = ExternalPorts.Peripheral.USB.Generation;

/** The generation saved for each speed in Gbps. */
const USB_SPEEDS: Record<number, UsbGeneration> = {
  0.012: "1.0",
  0.48: "2.0",
  5: "3.0",
  10: "3.1",
  20: "3.2",
  40: "4",
  80: "4",
};

/** `Gen 1` is 5 Gbps and `Gen 2` 10 Gbps for each lane, whatever the USB 3.x in front. */
function usbGenSpeed(text: string): number | undefined {
  const match = text.match(/Gen[\s.-]*([12])(?:x([12]))?(?!\d)/i);
  return match ? Number(match[1]) * 5 * Number(match[2] ?? 1) : undefined;
}

/**
 * The generation of one USB port. The USB 3 names were changed twice (`3.0`, `3.1 Gen 1` and
 * `3.2 Gen 1` are the same), so the speed decides: 5 Gbps is `3.0`, 10 Gbps `3.1`, 20 Gbps `3.2`.
 * @returns undefined when the text contradicts itself, or for a bare `USB 3.1` / `USB 3.2`
 * which does not tell the speed.
 */
export function usbGeneration(text?: string): UsbGeneration | undefined {
  if (!text) return undefined;
  if (/USB\s*-?\s*4(?![\d]|\.[1-9]|\s*(?:G|x))/i.test(text)) return "4";

  const [, value, unit] = text.match(/(\d+(?:\.\d+)?)\s*([GM])b(?:ps|\/s|it)/i) ?? [];
  const speed = value ? Number(value) / (unit.toUpperCase() === "M" ? 1000 : 1) : undefined;
  const genSpeed = usbGenSpeed(text);
  if (speed && genSpeed && speed !== genSpeed) return undefined;
  if (speed ?? genSpeed) return USB_SPEEDS[(speed ?? genSpeed) as number];

  const version = text.match(/USB\s*-?\s*(\d\.\d|\d(?!\s*x))(?![\d.])/i)?.[1];
  if (version === "1.0" || version === "1.1" || version === "1") return "1.0";
  if (version === "2.0" || version === "2") return "2.0";
  if (version === "3.0" || version === "3") return "3.0";
  return undefined;
}

/** `2.5G` for `2.5GbE`, `2500 Mbps`...; `1G` for `Gigabit`, `10/100/1000`. The highest speed counts. */
export function ethernetSpeed(text?: string): ExternalPorts.Network.Ethernet.Speed | undefined {
  if (!text) return undefined;
  const speeds = [
    ...[...text.matchAll(/(\d+(?:\.\d+)?)[\s-]*(?:G(?!en)|Gigabit)/gi)].map(([, value]) =>
      Number(value)
    ),
    ...[...text.matchAll(/\b(10000|5000|2500|1000|100)\b/g)].map(
      ([, value]) => Number(value) / 1000
    ),
  ];
  if (speeds.length === 0 && /gigabit|\bGbE\b/i.test(text)) speeds.push(1);
  const fastest = Math.max(...speeds);
  if (fastest === 0.1) return "10/100";
  return ExternalPorts.Network.Ethernet.Speed.options.find((option) => option === `${fastest}G`);
}

/** `Z790` for `Intel® Z790 Express Chipset`, `X870E` for `AMD X870E`. */
export function chipset(text?: string): string | undefined {
  return text?.match(/\b(?:TRX|WRX|[A-Z]{1,2})\d{2,3}[A-Z]?\b/)?.[0];
}

/** `SO-DIMM` for `SODIMM` / `SO-DIMM`; `DIMM` also for `UDIMM`, `RDIMM`, `Long-DIMM`... */
export function ramFormFactor(text?: string): FormFactor.RAM | undefined {
  if (/CAMM2/i.test(text ?? "")) return "CAMM2";
  if (/SO[\s-]*(?:U|R|C)?DIMM/i.test(text ?? "")) return "SO-DIMM";
  return /DIMM/i.test(text ?? "") ? "DIMM" : undefined;
}

/** `Mid-Tower` for `Mid Tower`, `ATX Mid-Tower`, `Middle Tower`... */
export function caseFormFactor(text?: string): FormFactor.Case | undefined {
  const size = text?.match(/(mini|micro|mid|full)(?:dle|i)?[\s-]*tower/i)?.[1].toLowerCase();
  return FormFactor.Case.options.find((option) => option.toLowerCase() === `${size}-tower`);
}

/** The modular type; a plain `Yes` does not tell which one. */
export function modular(text?: string): Modular | undefined {
  if (/semi/i.test(text ?? "")) return "Semi-Modular";
  if (/full/i.test(text ?? "")) return "Full-Modular";
  return /\bnon\b|^no\b/i.test(text ?? "") ? "Non-Modular" : undefined;
}

/**
 * The bearing type under its usual names; `Magnetic`, `EBR`... have no value. A `Hydro Bearing` is
 * not said to be a fluid dynamic one.
 */
export function bearing(text?: string): Bearing | undefined {
  if (/(?:fluid|hydro)[\s-]*dynamic|\b[FH]DB\b/i.test(text ?? "")) return "Fluid dynamic";
  if (/ball/i.test(text ?? "")) return "Ball";
  if (/rifle/i.test(text ?? "")) return "Rifle";
  if (/sleeve/i.test(text ?? "")) return "Sleeve";
  return /\bhydr(?:o|aulic)\b|liquid state/i.test(text ?? "") ? "Hydraulic" : undefined;
}

/** The metal of a cold plate or radiator: `Alluminium` (sic, in the schema) for `Aluminum`. */
export function metal(text?: string): Material.Metal | undefined {
  if (/nickel[\s-]*plated/i.test(text ?? "")) return "Nickel-Plated Copper";
  if (/copper/i.test(text ?? "")) return "Copper";
  if (/alum/i.test(text ?? "")) return "Alluminium";
  return Material.Metal.options.find((option) =>
    text?.toLowerCase().includes(option.toLowerCase())
  );
}

/** `HDMI 2.1b Type A, Standard`; undefined without a version, which the database needs. */
export function hdmi(version?: string) {
  const known = ExternalPorts.Display.HDMI.Version.options.find((option) => option === version);
  return known && ExternalPorts.Display.HDMI.toString(known, "Type A, Standard");
}

/** `DisplayPort 1.4a`; undefined without a version. */
export function displayPort(version?: string) {
  const known = ExternalPorts.Display.DisplayPort.Version.options.find(
    (option) => option === version
  );
  return known && ExternalPorts.Display.DisplayPort.toString(known);
}

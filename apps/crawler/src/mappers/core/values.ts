/**
 * Parsers shared by the brands, so that the same thing is always saved the same way
 * (the compatibility rules compare sockets, form factors... as plain strings).
 * They return undefined, or an empty list, for a text they do not understand.
 */
import { ExternalPorts, FormFactor, InternalConnectors } from "@pc-builder/shared/interface";
import { Efficiency } from "@pc-builder/shared/part/info/PSUSpec";

const NUMBER = String.raw`\d+(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?|\.\d+`;

const toNumber = (text: string) => Number(text.replace(/,/g, ""));

/** Every number of the text; `1,200` is one number. */
export function numbers(text?: string): number[] {
  return [...(text ?? "").matchAll(new RegExp(NUMBER, "g"))].map(([match]) => toNumber(match));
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
  const intel = text.match(/\b(?:FC|PL|SVLC)?LGA[\s-]*(\d{3,4}(?:-(?:v)?\d\b)?)/i);
  if (intel) return `LGA${intel[1].toLowerCase()}`;
  const amd = text.match(/\b(s?TRX?\d+|sWRX\d+|SP\d+|AM\d\+?|FM\d\+?)(?![\w+])/i);
  if (!amd) return undefined;
  const name = amd[1].toUpperCase();
  if (name.startsWith("AM") || name.startsWith("FM") || name.startsWith("SP")) return name;
  return name.replace(/^S?(TRX?|WRX)/, "s$1");
}

/** The sockets behind the shorthands of the cooler makers. */
const SOCKET_GROUPS: Record<string, string[]> = {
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
  const name = text?.match(/GDDR\d[XW]?/i)?.[0].toUpperCase();
  return InternalConnectors.SGRAM.options.find((option) => option === name);
}

/** `DDR5` in `DDR5 UDIMM`; `LPDDR5` has no value in the database. */
export function memoryType(text?: string): InternalConnectors.RAM | undefined {
  const name = text?.match(/(?:LP)?DDR\d?/i)?.[0].toUpperCase();
  return InternalConnectors.RAM.options.find(
    (option) => option === (name === "DDR" ? "DDR1" : name)
  );
}

/** `USB 3.2 Gen 2 Type-C` is saved as `3.2`; `USB4` as `4`. */
export function usbGeneration(text?: string): ExternalPorts.Peripheral.USB.Generation | undefined {
  const version = text?.match(/USB\s*-?\s*(\d(?:\.\d)?)/i)?.[1];
  if (!version) return undefined;
  const name = version.startsWith("4") ? "4" : version.includes(".") ? version : `${version}.0`;
  return ExternalPorts.Peripheral.USB.Generation.options.find(
    (option) => option === (name === "1.1" ? "1.0" : name)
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

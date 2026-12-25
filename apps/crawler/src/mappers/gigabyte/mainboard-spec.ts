import { FormFactor, InternalConnectors } from "@pc-builder/shared/interface";

import { MapContext } from "../core/types";
import { mainboardFormFactors, ramFormFactor, socket } from "../core/values";
import { joinLines, tidy } from "./mainboard-items";

/* --------------------------------------- Socket --------------------------------------- */

/** Sockets named by their number of pins, which the shared parser leaves out. */
function legacySocket(text: string): string | undefined {
  const name =
    text.match(/\bsocket\s*(478|479|423|754|939|940|775|A\b)/i)?.[1] ??
    text.match(/\b(?:PGA)?(423)(?:-pin)?\s*socket/i)?.[1];
  if (!name) return undefined;
  if (name === "775") return "LGA775";
  // The names of the processors: Intel calls them PGA478 and PGA423
  return /^4/.test(name) ? `PGA${name}` : `Socket ${name.toUpperCase()}`;
}

/** The socket of the pages that only name processors, when these or the chipset had just one. */
function impliedSocket(text: string, chipset?: string): string | undefined {
  if (/^built/i.test(text)) return undefined;
  if (chipset === "X79" || chipset === "C606") return "LGA2011";
  // The mobile Core 2 had another socket, but no Pentium D
  return /Core ?2/i.test(text.replace(/[®™]\s*/g, " ").replace(/\s+/g, " ")) &&
    /Pentium\W*D\b/i.test(text)
    ? "LGA775"
    : undefined;
}

/**
 * The socket on the board. The AMD boards list the processors that fit instead, e.g. "Socket
 * AM3/AM2+/AM2 processors": AM2 ones do not fit in an AM3 socket, so that board has an AM2+ one.
 */
export function boardSocket(text: string, chipset?: string): string | undefined {
  const spaced = text.replace(/socketTR4/i, "Socket TR4");
  const amd = ["AM3+", "AM2+", "AM2", "AM3"].filter((name) =>
    new RegExp(`\\b${name.replace("+", "\\+")}(?![\\w+])`, "i").test(spaced)
  );
  if (amd.includes("AM3+")) return "AM3+";
  if (amd.length > 1) return "AM2+";
  if (amd.length === 1) return amd[0];
  if (/\bFS1b\b/i.test(spaced)) return "AM1";
  if (/^Slot A\b/i.test(spaced)) return "Slot A";
  return socket(spaced) ?? legacySocket(spaced) ?? impliedSocket(spaced, chipset);
}

/* --------------------------------------- Chipset -------------------------------------- */

const VENDOR = /\b(?:Intel?R?|AMD|NVIDIA|VIA|ATI|SiS|ULi)(?=[\s\d-]|[A-Z]\d)[\s-]*/gi;

/** `nForce 570 SLI`, `GeForce 6100 / nForce 430`. */
function nvidiaChipset(text: string): string | undefined {
  const quadro = text.match(/Quadro NVS \w+/i)?.[0];
  const found = [
    ...text
      .replace(/-SLI/gi, " SLI")
      .replace(/\((4X)\)/i, "$1")
      .matchAll(
        /(geforce\s*\d{4}B?|nforce\s*(?:2(?=\s)|\d+[a-z]*))((?:\s+(?:Ultra\/SLI|Ultra|SLI|4X|LE|400\b|150\b|250(?:Gb)?|Integrated Graphics))*)/gi
      ),
  ].map(([, name, suffix]) =>
    `${name} ${suffix}`
      .replace(/geforce\s*/i, "GeForce ")
      .replace(/nforce\s*([234])\b/i, "nForce$1")
      .replace(/nforce\s*(?=\d{3})/i, "nForce ")
      .replace(/integrated graphics/i, "IGP")
      .replace(/\s+/g, " ")
      .trim()
  );
  if (quadro) found.unshift(quadro);
  const main = found[0]?.startsWith("nForce") ? found.slice(0, 1) : found.slice(0, 2);
  return main.join(" / ") || undefined;
}

/** `P45` out of `North Bridge: Intel® P45 Express Chipset`; the south bridge is left out. */
export function boardChipset(lines: string[]): string | undefined {
  // `North Bridge: Intel`, `® P45 Express Chipset`: the mark starts a line on some pages
  const joined = joinLines(
    lines
      .join("\n")
      .replace(/\n+\s*(?=®)/g, " ")
      .split("\n")
  );
  const north =
    joined.find((line) => /^(?:nor(?:th|ht)[\s-]*bridge|NB)\b/i.test(line)) ??
    joined.find((line) => !/^(?:[*(]|south[\s-]*bridge|super|VIA V-Link)/i.test(line));
  if (!north || (/^south[\s-]*bridge/i.test(joined[0]) && !/^(?:nor|NB)/i.test(north))) {
    return undefined;
  }

  if (/n?force|nvs/i.test(north)) return nvidiaChipset(joined.slice(0, 2).join(" / "));
  // `VIA VT8363 (KT133)`, `VIA P4M800Pro`
  const via =
    /\bVIA\b/i.test(north) &&
    north.match(/\b([KP][A-Z\d]{1,3}\d{3}[A-Z]?)(?![a-z\d]*\/)\s*(Pro)?\b/)?.slice(1);
  // The part number of the KT266
  if (via) return via.filter(Boolean).join(" ").replace("VT8366", "KT266");
  const sis = north.match(/SiS\s*(\d{3}[A-Z]*)/i)?.[1];
  if (sis) return `SiS${sis.toUpperCase()}`;

  const ati = north.match(/\bATI\s+(\w+(?:\s*Pro)?(?:\s*IGP)?)/i)?.[1];
  if (ati) return ati.replace(/(?<=\d)(?=IGP|Pro)/, " ");

  const model = north
    .replace(/^nor(?:th|ht)[\s-]*bridge(?:\s*chipset)?\s*:?\s*|^chipset\s*:?\s*/i, "")
    .replace(VENDOR, "")
    // `82845GE GMCH` is the part number of the 845GE
    .replace(/\b82(?=8\d\d)/, "")
    .match(/\b(?:[A-Z]{1,3})?\d{2,4}[A-Z]{0,2}(?:\/[A-Z]?\d{2,3}[A-Z]*)?\b/)?.[0];
  return model;
}

/* -------------------------------------- Form factor ----------------------------------- */

/** Sizes without a value in the schema; `XL-ATX` and `Flex-ATX` are not `ATX`. */
const OTHER_SIZE = /XL-ATX|flex-?ATX|micro[\s-]?BTX|\bCEB\b|\bSBC\b|mini-STX|micro-ITX/i;

export function formFactor(lines: string[], context: MapContext): FormFactor.Mainboard | undefined {
  if (lines.length === 0) return undefined;
  const text = lines
    .map(tidy)
    .join("\n")
    .replace(/mirco/gi, "Micro")
    .split(/chassis support/i)[0];
  const found = OTHER_SIZE.test(text) ? undefined : mainboardFormFactors(text)[0];
  if (!found) context.issue("mainboard_spec.form_factor", "no matching form factor", text);
  return found;
}

/* --------------------------------------- Memory --------------------------------------- */

/** `DDR4`, `DDR II` or a plain `DDR` (the first generation). */
function memoryTypes(text: string): InternalConnectors.RAM[] {
  const numbered = [...text.matchAll(/(?<!LP)DDR\s?([2-5]|I{2,3})(?![\d.])/gi)].map(([, name]) =>
    /^I/i.test(name) ? name.length : Number(name)
  );
  // The DDR2 boards also write "1.8V DDR DIMM", so only the data rates tell the first generation
  const first =
    numbered.length > 0 ? /DDR\s?(?:400|333)\b/i.test(text) : /(?<!LP)DDR(?!\s?\d\b)/i.test(text);
  const names = [...new Set([...(first ? [1] : []), ...numbered])].map((value) => `DDR${value}`);
  return InternalConnectors.RAM.options.filter((option) => names.includes(option));
}

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

const LISTED_SLOTS =
  /^(\d+)(?!\d|[\s-]*pin)\s*x?\s*.*?\b(?:DIMMs?|RIMM|DDR|SDRAM)\s*(?:memory\s*)?(?:socket|slot)/i;

function slotCount(text: string): number | undefined {
  const label = text.match(/DIMM (?:slots?|sockets?)\s*:\s*([^\n]+)/i)?.[1];
  // `2 DIMMs for DDR2, 4 DIMMs for DDR` are six slots
  const groups = [...(label ?? "").matchAll(/(\d+)\s*DIMMs? for/gi)];
  if (groups.length > 0) return sum(groups.map(([, count]) => Number(count)));
  if (label) return Number(label.match(/\d+/)?.[0]) || undefined;

  const lines = text.split("\n").filter((line) => !/^[*(]/.test(line));
  const counted = (pattern: RegExp) => lines.flatMap((line) => line.match(pattern)?.[1] ?? []);
  // Each memory type has its slots, but the pages of X299 repeat those for each family of processors
  const listed: Record<string, number> = {};
  for (const line of lines) {
    const count = Number(line.match(LISTED_SLOTS)?.[1] ?? 0);
    const type = line.match(/DDR(?: ?(?:[2-5]|I+)\b)?/i)?.[0] ?? "";
    if (count) listed[type] = Math.max(listed[type] ?? 0, count);
  }
  const second = counted(/(?:\band |^)(\d+) DDR DIMM(?: slots|s of)/i).map(Number);
  const slots = sum([...Object.values(listed), ...second]);
  if (slots > 0) return slots;

  const modules = counted(/^(\d+)\s*x?\s*(?:DIMMs?\b|18[48][\s-]?pin)/i);
  if (modules.length > 0) return sum(modules.map(Number));
  const capacity = [...text.matchAll(/\bby\s*(\d+)\s*(?:DIMM|RIMM)\s*slots?/gi)];
  return capacity.length > 0 ? Math.max(...capacity.map(([, count]) => Number(count))) : undefined;
}

export function memory(lines: string[], context: MapContext) {
  if (lines.length === 0) return {};
  const text = lines.map(tidy).join("\n");
  const summary = text.split("\n").slice(0, 3).join(" / ");

  const types = memoryTypes(text);
  if (types.length !== 1) {
    const reason = types.length > 1 ? "several memory types on one board" : "no matching type";
    context.issue("mainboard_spec.ram_interface", reason, summary);
  }
  const ram_slot = slotCount(text);
  if (!ram_slot) context.issue("mainboard_spec.ram_slot", "number of slots not stated", summary);

  return {
    ram_form_factor: ramFormFactor(text),
    ram_interface: types.length === 1 ? types[0] : undefined,
    ram_slot,
  };
}

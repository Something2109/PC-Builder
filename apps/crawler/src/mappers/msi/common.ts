import { ExternalPorts } from "@pc-builder/shared/interface";
import { Products } from "@pc-builder/shared/part";

import { externalPortType } from "../core/names";
import { RecordReader } from "../core/reader";
import { LineRule, productLine } from "../core/series";
import { MapContext, PartDraft } from "../core/types";

const TOP_LINES: readonly LineRule[] = [
  [/\bMEG\b/i, "MEG"],
  [/\bMPG\b/i, "MPG"],
  [/\bMAG\b/i, "MAG"],
  [/\bSPATIUM\b/i, "SPATIUM"],
];

const OTHER_LINES: readonly LineRule[] = [
  [/\bSUPRIM\b/i, "SUPRIM"],
  [/\bEXPERT\b/i, "EXPERT"],
  [/\bVANGUARD\b/i, "VANGUARD"],
  [/\bLIGHTNING\b/i, "LIGHTNING"],
  [/\bVENTUS\b/i, "VENTUS"],
  [/\bMECH\b/i, "MECH"],
  [/\bARMOR\b/i, "ARMOR"],
  [/\bSEA\s+HAWK\b/i, "SEA HAWK"],
  [/\bAERO\b/i, "AERO"],
  [/\bSHADOW\b/i, "SHADOW"],
  [/\bINSPIRE\b/i, "INSPIRE"],
  [/\bGAMING\b/i, "GAMING"],
];

const COMMON_LINES: readonly LineRule[] = [...TOP_LINES, ...OTHER_LINES];
const SSD_LINES: readonly LineRule[] = [...TOP_LINES, [/^M\d{3}\b/i, "SPATIUM"], ...OTHER_LINES];
const MAIN_LINES: readonly LineRule[] = [...COMMON_LINES, [/\bPRO\b/i, "PRO"]];

/** The broad product line of an MSI model name. */
export function msiSeries(name: string, product?: Products): string | undefined {
  if (product === Products.SSD) return productLine(name, SSD_LINES);
  if (product === Products.MAIN) return productLine(name, MAIN_LINES);
  return productLine(name, COMMON_LINES);
}

type PortName =
  | ExternalPorts.Network
  | ExternalPorts.Peripheral
  | ExternalPorts.Display
  | ExternalPorts.Audio
  | ExternalPorts.Interaction;

/** The fields every MSI page has. The models are unique, and no page gives a part number. */
export function basics(record: RecordReader, product?: Products): PartDraft & { name: string } {
  const name = record.text("Model")?.replace(/[™®]/g, "");
  if (!name) throw new Error("the record has no model");
  return {
    name,
    code_name: name,
    series: msiSeries(name, product),
    url: record.text("url"),
    image_url: record.text("img"),
  };
}

/** One page describes both colors of `MAG CORELIQUID I360 / WHITE`: they are two parts. */
export function withColors<T extends PartDraft & { name: string }>(part: T): T[] {
  const base = part.name.match(/^(.+?)\s*\/\s*WHITE$/i)?.[1];
  if (!base) return [part];
  return [base, `${base} WHITE`].map((name) => ({ ...part, name, code_name: name }));
}

/** The sizes in mm of `430 x 215 x 480 mm / 16.93 x 8.46 x 18.9 inches`. */
export const millimeters = (text?: string) => text?.split(/\s\/\s/)[0];

/** Report the value of a cell that nothing could be read from. */
export function parsed<T>(
  value: T | undefined,
  text: string | undefined,
  field: string,
  context: MapContext,
  reason = "no matching value"
): T | undefined {
  if (value === undefined && text) context.issue(field, reason, text);
  return value;
}

/** The row of a port, out of its final name. */
export function portRow(name: string | undefined, count = 1) {
  const type = name && externalPortType(name);
  // The type is only known for the final names
  return type ? [{ type, name: name as PortName, count }] : [];
}

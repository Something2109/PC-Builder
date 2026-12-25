import { ExternalPorts } from "@pc-builder/shared/interface";
import { Infos } from "@pc-builder/shared/part";

import { analogDisplayPort, audioPort, button, externalPortType, ps2Port } from "../core/names";
import { MapContext, PartDraft } from "../core/types";
import { displayPort, ethernetSpeed, hdmi, usbGeneration } from "../core/values";
import { Item } from "./split";

const { Ethernet } = ExternalPorts.Network;
const { USB } = ExternalPorts.Peripheral;

type Speed = ExternalPorts.Network.Ethernet.Speed;
export type PortRow = NonNullable<PartDraft[Infos.EXTERNAL_PORTS]>[number];
export type PortName = NonNullable<PortRow["name"]>;

const FIELD = "external_ports";
const toRow = (name: PortName, count: number): PortRow => ({
  type: externalPortType(name),
  name,
  count,
});

/** What the other cells of the page tell about the rear ports. */
export type PortHints = {
  /** The `Graphics` cell, which has the versions of the display ports. */
  graphics: string;
  /** The network controllers. */
  lan: string;
  /** The `USB` list. */
  usb: Item[];
};

/** `USB 10G` is `USB 10Gbps`, and `USB 3.2 Gen Gen 2` a typo. */
export const generation = (text: string) =>
  /Thunderbolt\s*[45]/i.test(text)
    ? "4"
    : usbGeneration(text.replace(/USB (\d+)G\b/g, "USB $1Gbps").replace(/Gen Gen/, "Gen"));

export const isUsb = (text: string) =>
  /^(?:USB(?!\s*BIOS)|(?:Intel )?Thunderbolt|\dGb\/s port)/i.test(text);

type Connectors = { a: number; c: number };

const CONNECTOR =
  /(\d+)\s*(?:x|\+|for)\s*(?:\+\s*)?(?:audio\s*)?(?:USB\s*)?Type\s*-?\s*([AC])(?![a-z])/gi;
const names = (text: string, type: "A" | "C") =>
  new RegExp(`Type\\s*-?\\s*${type}(?![a-z])`, "i").test(text);

/** Read `(3 x Type-A + 1 x USB Type-C)`, `(1 for audio USB Type-C)` or `Type-A + USB Type-C`. */
export function usbConnectors({ count, text }: Item): Connectors | undefined {
  const counted = { a: 0, c: 0 };
  for (const [, value, type] of text.matchAll(CONNECTOR)) {
    counted[type.toUpperCase() === "A" ? "a" : "c"] += Number(value);
  }
  const total = counted.a + counted.c;
  if (total === count) return counted;
  const [hasA, hasC] = [names(text, "A"), names(text, "C")];
  // One of each: `Type-A + USB Type-C`, `(1 x Type-A + USB Type-C)`
  if (total <= 1 && hasA && hasC) return count === 2 ? { a: 1, c: 1 } : undefined;
  if (counted.c === 1 && total === 1 && /audio/i.test(text)) return { a: count - 1, c: 1 };
  if (total > 0) return undefined;
  if (hasA) return { a: count, c: 0 };
  return hasC ? { a: 0, c: count } : undefined;
}

/** The connectors of the same ports in the `USB` list. */
function hintedConnectors(item: Item, speed: string, usb: Item[]): Connectors | undefined {
  const same = usb.filter(
    ({ count, text }) =>
      count === item.count &&
      generation(text) === speed &&
      !/header|connector|mid-board/i.test(text)
  );
  return same.length === 1 ? usbConnectors(same[0]) : undefined;
}

function usb(item: Item, hints: PortHints, context: MapContext): PortRow[] {
  const { count, text } = item;
  const speed = generation(text);
  if (!speed) {
    context.issue(FIELD, "unknown USB generation", `${count} x ${text}`);
    return [];
  }

  // The pages name the Type-C ports; only the oldest ones do not for the ports of 10 Gbps
  const untold = !names(text, "A") && !names(text, "C") && ["2.0", "3.0"].includes(speed);
  const connectors =
    usbConnectors(item) ??
    hintedConnectors(item, speed, hints.usb) ??
    (untold ? { a: count, c: 0 } : undefined);
  if (!connectors) {
    context.issue(FIELD, "unknown USB connectors", `${count} x ${text}`);
    return [];
  }
  const { a, c } = connectors;
  return [
    ...(a > 0 ? [toRow(USB.toString(speed, "Type-A"), a)] : []),
    ...(c > 0 ? [toRow(USB.toString(speed, "Type-C"), c)] : []),
  ];
}

/** The speed of the controllers, as given by the pages that name both the chip and the speed. */
const CHIPS: [RegExp, Speed][] = [
  [/\bI2(?:10|11|17|18|19)|\b(?:RTL)?81(?:11|68)|L8200A/i, "1G"],
  [/\bI22[56]|RTL8125/i, "2.5G"],
  [/AQC-?111/i, "5G"],
  [/AQC-?1(?:07|13)|X550/i, "10G"],
];

const lanSpeed = (text: string) =>
  CHIPS.find(([chip]) => chip.test(text))?.[1] ?? ethernetSpeed(text);

/** The speed of every network controller of the page. */
const controllerSpeeds = (text: string) =>
  text
    .split(/(?=Intel|Realtek|Marvell|Aquantia|Qualcomm)/)
    .map(lanSpeed)
    .filter((speed) => speed !== undefined);

function lanPorts(items: Item[], lan: string, context: MapContext): PortRow[] {
  const known: { speed: Speed; count: number }[] = [];
  const unknown: Item[] = [];
  for (const item of items) {
    const speed = lanSpeed(item.text);
    // `dual` is the controller: its two ports are counted once or twice
    const count = /\bdual\b/i.test(item.text) ? Math.max(item.count, 2) : item.count;
    if (speed) known.push({ speed, count });
    else unknown.push(item);
  }
  const rows = known.map(({ speed, count }) => toRow(Ethernet.toString(speed, "RJ45"), count));
  const missing = unknown.reduce((sum, { count }) => sum + count, 0);
  if (missing === 0) return rows;

  // The controllers of the ports without a speed
  const speeds = controllerSpeeds(lan);
  for (const { speed } of known) {
    if (speeds.includes(speed)) speeds.splice(speeds.indexOf(speed), 1);
  }
  if (new Set(speeds).size === 1) {
    return [...rows, toRow(Ethernet.toString(speeds[0], "RJ45"), missing)];
  }
  if (speeds.length === missing) {
    return [...rows, ...speeds.map((speed) => toRow(Ethernet.toString(speed, "RJ45"), 1))];
  }
  unknown.forEach(({ count, text }) =>
    context.issue(FIELD, "unknown LAN speed", `${count} x ${text} / ${lan}`)
  );
  return rows;
}

/** The highest version named after the port: it can depend on the processor. */
function version(text: string, port: "HDMI" | "DisplayPort"): string | undefined {
  const pattern = new RegExp(
    `${port}[\\s-]{0,3}(\\d\\.\\d[ab]?(?:\\s*/\\s*\\d\\.\\d[ab]?)*)`,
    "gi"
  );
  return [...text.matchAll(pattern)]
    .flatMap(([, list]) => list.split(/\s*\/\s*/))
    .reduce<string | undefined>(
      (best, next) => (best && parseFloat(best) >= parseFloat(next) ? best : next),
      undefined
    );
}

/** The final name of a port that is neither USB nor LAN. */
function portName(text: string, graphics: string): PortName | undefined {
  const versions = `${text} ${graphics}`;
  if (/^HDMI/i.test(text)) return hdmi(version(versions, "HDMI"));
  if (/^(?:DisplayPort|DP\b)/i.test(text) && !/\bIN\b|Input/i.test(text)) {
    return displayPort(version(versions, "DisplayPort"));
  }
  if (/^DVI\b/i.test(text)) return analogDisplayPort(text) ?? analogDisplayPort(dviOf(graphics));
  return analogDisplayPort(text) ?? ps2Port(text) ?? button(text) ?? audioPort(text);
}

const dviOf = (graphics: string) => graphics.match(/DVI-[DIA]\b/)?.[0] ?? "";

/** The Wi-Fi card and its antennas are not ports, and the Q-Code is a display. */
const IGNORED = /^(?:ASUS |Intel )?(?:\dx\d )?Wi-?Fi|^(?:V-|Vertical )?M\.2|^Q-Code/i;

/** The rows of the rear ports. Everything without a column is reported. */
export function rearPorts(items: Item[], hints: PortHints, context: MapContext): PortRow[] {
  const rows: PortRow[] = [];
  const lan: Item[] = [];

  for (const item of items) {
    const { count, text } = item;
    if (count === 0 || IGNORED.test(text)) continue;
    if (isUsb(text)) rows.push(...usb(item, hints, context));
    else if (/Ethernet|\bLAN\b|^Realtek RTL/i.test(text)) lan.push(item);
    else {
      const name = /^\S*\s?(?:Audio jack|\d-channel Audio)/i.test(text)
        ? undefined
        : portName(text.split("*")[0], hints.graphics);
      if (name) rows.push(toRow(name, count));
      else {
        const reason = /audio/i.test(text) ? "functions of the jacks not told" : "no final name";
        context.issue(FIELD, reason, `${count} x ${text}`);
      }
    }
  }
  return [...rows, ...lanPorts(lan, hints.lan, context)];
}

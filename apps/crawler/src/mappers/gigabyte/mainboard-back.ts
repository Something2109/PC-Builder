import { ExternalPorts } from "@pc-builder/shared/interface";

import { analogDisplayPort, audioPort, button } from "../core/names";
import { MapContext } from "../core/types";
import { displayPort, ethernetSpeed, hdmi } from "../core/values";
import {
  collect,
  isFootnote,
  Item,
  joinLines,
  Outcome,
  splitItems,
  tidy,
  toItem,
} from "./mainboard-items";
import { usbItem } from "./mainboard-usb";

const { Audio, Network, Peripheral } = ExternalPorts;

type PortName =
  | ExternalPorts.Audio.HDAudio
  | ExternalPorts.Audio.SPDIF
  | ExternalPorts.Network
  | ExternalPorts.Peripheral
  | ExternalPorts.Display
  | ExternalPorts.Interaction;
export type PortRow = { type: ExternalPorts.Type; name: PortName; count: number };

type Speed = ExternalPorts.Network.Ethernet.Speed;

const row = (type: ExternalPorts.Type, name: PortName, count: number): PortRow => ({
  type,
  name,
  count,
});
const issue = (reason: string, value?: string): Outcome<PortRow> => ({ issue: { reason, value } });
const NO_TYPE = "no matching port type";

/* ---------------------------------- Display versions ---------------------------------- */

type Kind = "HDMI" | "DisplayPort";
type DisplayEntry = { kind: Kind | "other"; count: number; version?: string };

const VERSION = /^(?:HDMI|DisplayPort)\s*(\d\.\d[abc]?)/i;
const DISPLAY: Record<Kind, RegExp> = {
  HDMI: /^HDMI/i,
  DisplayPort: /^Display\s?Ports?\b(?! In)|^Display$/i,
};

/**
 * The versions of "Onboard Graphics", where a note such as `* Support for HDMI 2.1 version`
 * follows the ports it is about.
 */
function displayEntries(lines: string[]): DisplayEntry[] {
  const entries: DisplayEntry[] = [];

  for (const line of joinLines(lines)) {
    const note = line.match(/^\*\s*support for (HDMI|DisplayPort) (\d\.\d[abc]?)/i);
    if (note) {
      const kind: Kind = /hdmi/i.test(note[1]) ? "HDMI" : "DisplayPort";
      // After a USB Type-C port or the front HDMI one, the note is about that port
      if (entries[entries.length - 1]?.kind === "other") continue;
      for (const entry of entries) if (entry.kind === kind) entry.version ??= note[2];
      continue;
    }
    if (isFootnote(line)) continue;

    const { count = 1, text } = toItem(line);
    const kind = (["HDMI", "DisplayPort"] as const).find((name) => DISPLAY[name].test(text));
    if (kind) entries.push({ kind, count, version: text.match(VERSION)?.[1] });
    else if (/^(?:front|mini)|type-c|thunderbolt/i.test(text))
      entries.push({ kind: "other", count });
  }
  return entries;
}

/** The version of each port, when the source tells which one has which. */
function portVersions(kind: Kind, ports: number, entries: DisplayEntry[]) {
  const versions = entries
    .filter((entry) => entry.kind === kind)
    .flatMap(({ count, version }) => Array.from({ length: count }, () => version));
  if (versions.length === ports) return versions;
  const distinct = [...new Set(versions)];
  return Array.from({ length: ports }, () => (distinct.length === 1 ? distinct[0] : undefined));
}

/* --------------------------------------- Network -------------------------------------- */

/** The unit glued to the number (`10/100/1000Mbit`) hides it from the shared parser. */
function speed(text: string): Speed | undefined {
  const spaced = text
    .replace(/(?<=\d)(?=[MG]bi?[tp])/gi, " ")
    .replace(/100 Gbps/, "100 Mbps")
    .replace(/giga LAN|gigabyte ethernet/i, "Gigabit");
  // Without a speed, only the model of the chip is left: `Realtek 8100C LAN chip`
  if (!/\d\s*G(?:bE|bit|bps|BASE)|gigabit|\bGbE|10\/100|\d\s*M(?:b|bit|bps)\b/i.test(spaced)) {
    return undefined;
  }
  return ethernetSpeed(spaced.replace(/^.*?(?=\b(?:2\.5|5|10)?\s*GbE|gigabit|\(|10\/100)/i, ""));
}

const CHIP = /\blan\b|ethernet|chip|\bphy\b|\(10\/100|GbE|\bi2\d\d/i;
type Chips = { speeds: (Speed | undefined)[]; many: boolean };

/** The speed of each network chip, undefined when only its name is given. */
function chipSpeeds(lines: string[], isLanCell: boolean): Chips {
  const chips = joinLines(lines).filter((line) => {
    if (isFootnote(line) || /^support/i.test(line)) return false;
    return isLanCell ? CHIP.test(line) : /\blan\b|ethernet|\bphy\b|1000/i.test(line);
  });
  const speeds = chips.flatMap((line) => {
    const { count, text } = toItem(line);
    const dual = /^(?:dual|two)\b/i.test(text) || /supporting 2 RJ/i.test(text) ? 2 : 1;
    return Array.from({ length: count ?? dual }, () => speed(text));
  });
  // The LAN cell of a board with two of the same chip may write it once
  const once = isLanCell && chips.length === 1 && toItem(chips[0]).count === undefined;
  return { speeds, many: once || chips.some((line) => /\bchips\b/i.test(line)) };
}

function network({ count = 1, text }: Item, { speeds, many }: Chips): Outcome<PortRow> {
  const lan = (value: Speed, total: number) =>
    row("Network", Network.Ethernet.toString(value, "RJ45"), total);
  const own = speed(text);
  if (own) return { rows: [lan(own, count)] };

  const known = speeds.filter((value) => value !== undefined);
  if (known.length === 0) return issue("network speed not stated");
  if (known.length === speeds.length) {
    if (speeds.length === count) return { rows: known.map((value) => lan(value, 1)) };
    // A controller and its transceiver are two chips for one port
    const same = new Set(speeds).size === 1;
    if (same && (many || speeds.length > count)) return { rows: [lan(known[0], count)] };
  }
  const list = speeds.map((value) => value ?? "?").join(", ");
  return issue("speed of each network port not clear", `${count} x ${text}: ${list}`);
}

/* ---------------------------------------- Audio --------------------------------------- */

/** A jack shared by two inputs has no name; every other one goes by its function. */
function jackName(text: string) {
  return /line[\s-]?in.*mic/i.test(text) ? undefined : audioPort(text);
}

/** `3 x audio jacks (Line In, Line Out, Mic In)` or `Audio (1 x Line-in / ...) connector`. */
function audioJacks({ count, text }: Item): Outcome<PortRow> {
  const list = text
    .replace(/;\s*additional.*$/i, "")
    .replace(/surround speaker out\s*\(\s*rear speaker out\s*\)/gi, "Rear Speaker Out")
    .replace(/cent(?:er|re)\s*[/,(]?\s*subwoofer\)?(?:\s*speaker\s*out)?/gi, "Center")
    .replace(/^audio[^(]*\(/i, "")
    .replace(/\)?\s*(?:(?:connectors?|ports?)(?:<\/)?|on board)?\s*$/i, "");
  if (!/line|mic/i.test(list)) return issue("audio jacks not detailed");

  const split = (separator: string | RegExp) =>
    list.split(separator).map((part) => toItem(part.trim()));
  const totalOf = (items: Item[]) => items.reduce((sum, item) => sum + (item.count ?? 1), 0);
  const listed = split(list.includes(",") ? "," : "/");
  // `6 x audio jacks (..., Line In/Mic In, Line Out)` has one jack for each of the two inputs
  const jacks = totalOf(split(/[,/]/)) === count ? split(/[,/]/) : listed;
  if (/audio/i.test(text) && count !== undefined && totalOf(jacks) !== count) {
    return issue("audio jacks do not add up");
  }

  const single = jacks.length === 1 ? count : undefined;
  const rows = jacks.flatMap((item) => {
    const name = jackName(item.text);
    return name ? [row("Audio", name, item.count ?? single ?? 1)] : [];
  });
  return rows.length === jacks.length
    ? { rows }
    : { rows, issue: { reason: "audio jack without a matching type" } };
}

function spdif({ count = 1, text }: Item): Outcome<PortRow> {
  const kinds = Audio.SPDIF.Interface.options.filter((name) => new RegExp(name, "i").test(text));
  if (kinds.length === 0) return issue("S/PDIF type not stated");
  return { rows: kinds.map((kind) => row("Audio", Audio.SPDIF.toString(kind), count)) };
}

/* ----------------------------------- Peripherals, others ------------------------------ */

function ps2({ count, text }: Item): Outcome<PortRow> {
  const port = (name: ExternalPorts.Peripheral.PS2.Port, total = 1) =>
    row("Peripheral", Peripheral.PS2.toString(name), total);
  const keyboard = /keyboard/i.test(text);
  const mouse = /mouse/i.test(text);
  if (!keyboard && !mouse) return issue(NO_TYPE);
  if (keyboard !== mouse) return { rows: [port(keyboard ? "Keyboard" : "Mouse", count)] };
  // `PS/2 Keyboard/Mouse` without a count, or `2 x PS/2 ports (Keyboard/Mouse)`, are two ports
  return { rows: count === 1 ? [port("Dual")] : [port("Keyboard"), port("Mouse")] };
}

function usb({ count = 1, text }: Item, usbCell: string, graphics: string): Outcome<PortRow> {
  // Seen on one board: `8 USB 2.0/1.1 ports (rear x 4, front x 4 via cable)`
  const rear = text.match(/rear x (\d)/i)?.[1];
  if (/by cable/i.test(text) && !rear) return {};

  const connector = /type-?c/i.test(text) ? "Type-C" : "Type-A";
  // A bare `USB Type-C port (DisplayPort)` has its speed in "Onboard Graphics"
  const other = graphics.match(/USB Type-C\S* ports?, supporting (USB \d\.\d(?: Gen \S+)?)/i)?.[1];
  const generation =
    usbItem(text, usbCell) ??
    (connector === "Type-C" && other ? usbItem(other, usbCell) : undefined);
  if (!generation) return issue("USB speed not stated");
  const name = Peripheral.USB.toString(generation, connector);
  return { rows: [row("Peripheral", name, rear ? Number(rear) : count)] };
}

/** One button for two functions (`power/reset button`) has no name. */
function buttonName(text: string) {
  if (/power\/reset/i.test(text)) return undefined;
  return button(text.replace(/clearing/i, "clear").replace(/switch$/i, "button"));
}

/** Leftovers that are not ports of the back panel. */
const NOT_A_PORT = /^(?:connectors?(?:<\/)?|IrDA.*|IDE ?1 and.*|FDD.*|front audio connector)$/i;

export type BackPanelCells = {
  back: string[];
  graphics: string[];
  usb: string[];
  lan: string[];
  chipset: string[];
};

/** Every port of "Back Panel Connectors"; the other cells give the versions and speeds. */
export function backPanel(cells: BackPanelCells, context: MapContext): PortRow[] {
  const items = splitItems(cells.back);
  const graphics = cells.graphics.map(tidy).join("\n");
  const usbCell = cells.usb.map(tidy).join("\n");
  const entries = displayEntries(cells.graphics);
  const chips = chipSpeeds(cells.lan.length > 0 ? cells.lan : cells.chipset, cells.lan.length > 0);

  const versionsOf = (kind: Kind) => {
    const ports = items.filter((item) => DISPLAY[kind].test(item.text));
    const total = ports.reduce((sum, item) => sum + (item.count ?? 1), 0);
    return portVersions(kind, total, entries);
  };
  const left = { HDMI: versionsOf("HDMI"), DisplayPort: versionsOf("DisplayPort") };

  const display = (kind: Kind, { count = 1, text }: Item): Outcome<PortRow> => {
    const own = text.match(VERSION)?.[1];
    const names = left[kind]
      .splice(0, count)
      .map((version) => (kind === "HDMI" ? hdmi(own ?? version) : displayPort(own ?? version)));
    return {
      rows: names.flatMap((name) => (name ? [row("Display", name, 1)] : [])),
      issue: names.every(Boolean) ? undefined : { reason: `${kind} version not stated` },
    };
  };

  const classify = (item: Item): Outcome<PortRow> => {
    const { count = 1, text } = item;
    const pressed = buttonName(text);
    const analog = /^x?(?:DVI|D-Sub|VGA)/i.test(text) ? analogDisplayPort(text) : undefined;

    if (NOT_A_PORT.test(text)) return {};
    if (pressed) return { rows: [row("Interaction", pressed, count)] };
    if (analog) return { rows: [row("Display", analog, count)] };
    if (/^thunderbolt [45]/i.test(text)) {
      return { rows: [row("Peripheral", Peripheral.USB.toString("4", "Type-C"), count)] };
    }
    if (/^thunderbolt/i.test(text) && !/USB \d/i.test(text)) return issue("Thunderbolt port");
    if (/eSATA/i.test(text)) return issue(NO_TYPE);
    if (/^USB|^thunderbolt/i.test(text)) return usb(item, usbCell, graphics);
    if (/^PS\/2/i.test(text)) return ps2(item);
    if (/RJ[\s-]?45|\bLAN\b/i.test(text)) return network(item, chips);
    if (DISPLAY.HDMI.test(text)) return display("HDMI", item);
    if (DISPLAY.DisplayPort.test(text)) return display("DisplayPort", item);
    if (/S\s*\/?\s*P[\s/-]*DIF/i.test(text)) return spdif(item);
    if (/audio|^line[\s-]?(?:in|out)|^mic/i.test(text)) return audioJacks(item);
    return issue(NO_TYPE);
  };

  return collect(items, classify, "external_ports", context);
}

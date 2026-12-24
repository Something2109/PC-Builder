import { InternalConnectors } from "@pc-builder/shared/interface";

import { fanHeader, powerConnector } from "../core/names";
import { RecordReader } from "../core/reader";
import { MapContext, PartDraft } from "../core/types";
import { UsbPorts, usbName } from "./mainboard-usb";

type Headers = {
  power: NonNullable<PartDraft["mainboard_power"]>;
  fan: NonNullable<PartDraft["mainboard_fan"]>;
  usb: NonNullable<PartDraft["mainboard_usb"]>;
};

/** The headers and buttons no table stores. */
const OTHER = [
  /audio/i,
  /system panel|front panel|panel (?:display )?switch|panel backlight|touch panel/i,
  /intrusion|\bTPM\b|serial port|parallel port|com port|printer port|microphone/i,
  /\bTBT\b|\bRTD3\b|thunderbolt|USB4 card/i,
  /tuning controller|jumper|slow mode|debug|v-check|OC (?:retry|force)|JBLK/i,
  /RGB|\bLED\b|RAINB[O0]W|CORSAIR/i,
  /thermal sensor|water flow|LVDS|_PWR_SEL|brightness|SMBUS|multi-power sync|virtual RAID/i,
  /(?:power|reset|flash BIOS) button/i,
  // The front USB-C charger, and the video output of the management chip
  /quick charge|VGA D-Sub/i,
  // Counted from the storage
  /\bM\.2\b|SATA 6G|U\.2/i,
];

/** The lines start with a count, the others go on with the line before. */
function items(lines: string[]) {
  const result: string[] = [];
  for (const line of lines) {
    if (/^\d+ ?x|^\d-pin|^v-check/i.test(line) || result.length === 0) result.push(line);
    else result[result.length - 1] += ` ${line}`;
  }
  return result.map((text) => {
    const [, count, name] = text.match(/^(\d+) ?x ?(.*)/i) ?? [];
    return { text, name: name ?? text, count: count ? Number(count) : undefined };
  });
}

function addPower(headers: Headers, item: { text: string; name: string }, count: number) {
  const both = item.name.match(/^8\+(\d)x 4-pin ATX 12V/i);
  if (both) {
    headers.power.push({ type: "ATX 12V 4 + 4 pin", count });
    headers.power.push({ type: "ATX 12V 4 pin", count: Number(both[1]) });
    return true;
  }
  // The SATA power connectors of a 12VO board feed the drives
  const type = /SATA/i.test(item.name) ? undefined : powerConnector(item.name);
  const known = InternalConnectors.Power.Mainboard.options.find((option) => option === type);
  if (!known) return false;
  headers.power.push({ type: known, count });
  return true;
}

function addFan(headers: Headers, item: { name: string }, count: number) {
  // An `extend fan` header does not say what it cools
  const type = fanHeader(item.name);
  const pins = item.name.match(/^(\d)-pin/)?.[1];
  const connector = InternalConnectors.Fan.Connector.options.find(
    (option) => option === `${pins} pin`
  );
  if (!type || !connector) return false;
  headers.fan.push({ type, connector, count });
  return true;
}

/** The old pages: one line for every kind of connector. */
function listedHeaders(lines: string[], context: MapContext) {
  const headers: Headers = { power: [], fan: [], usb: [] };
  for (const item of items(lines)) {
    const { name, count } = item;
    if (/^USB/i.test(name)) {
      const generation = usbName(name);
      // Page 99 counts the ports of the headers, two for each
      const isPorts = /ports through/i.test(name);
      const connector = /Type-C/i.test(name) ? ("Type-C" as const) : ("Type-A" as const);
      if (generation && count) {
        headers.usb.push({ generation, connector, count: isPorts ? count / 2 : count });
      } else context.issue("mainboard_usb", "unknown USB header", item.text);
    } else if (OTHER.some((pattern) => pattern.test(name))) {
      continue;
    } else if (/fan|water-?\s?pump/i.test(name)) {
      if (!count || !addFan(headers, item, count))
        context.issue("mainboard_fan", "unknown fan header", item.text);
    } else if (/power connector/i.test(name)) {
      if (!count || !addPower(headers, item, count))
        context.issue("mainboard_power", "no matching power connector", item.text);
    } else {
      context.issue("mainboard_connector", "unknown connector", item.text);
    }
  }
  return headers;
}

/** The new pages: `1x Power Connector(ATX_PWR)2x Power Connector(CPU_PWR)1x CPU Fan1x Pump Fan...`. */
function gluedHeaders(text: string, context: MapContext) {
  const headers: Headers = { power: [], fan: [], usb: [] };
  const flat = text.replace(/\n/g, " ").replace(/(?=V-check)/, "1x ");
  for (const [item, count, name] of flat.matchAll(/(\d)x (.+?)(?=\dx |$)/g)) {
    if (/ATX_PWR/.test(name)) {
      headers.power.push({ type: "ATX Main 20 + 4 pin", count: Number(count) });
    } else if (/CPU_PWR/.test(name)) {
      context.issue("mainboard_power", "the pins of the CPU connector are not stated", item);
    } else if (/ARGB\+FAN|\bfan\b/i.test(name)) {
      context.issue("mainboard_fan", "the pins of the header are not stated", item);
    } else if (!/^USB [\d.]+/.test(name) && !OTHER.some((pattern) => pattern.test(name))) {
      context.issue("mainboard_connector", "unknown connector", item);
    }
  }
  return headers;
}

/** A Type-A or USB 2.0 header carries two ports, a Type-C header one. */
const headersOfPorts = (ports: UsbPorts[]): Headers["usb"] =>
  ports
    .filter(({ place }) => place === "front")
    .map(({ generation, connector = "Type-A", count }) => ({
      generation,
      connector,
      count: connector === "Type-C" ? count : Math.ceil(count / 2),
    }));

export function internalHeaders(record: RecordReader, ports: UsbPorts[], context: MapContext) {
  const glued = record.text("Internal IO");
  const lines = [
    ...record.lines("Internal connectors"),
    ...record.lines("Power Connectors"),
    ...record.lines("Fan Connectors"),
    ...record.lines("System Connectors"),
    ...record.lines("Internal USB Connectors"),
  ];
  const headers = glued ? gluedHeaders(glued, context) : listedHeaders(lines, context);
  if (headers.usb.length === 0) headers.usb = headersOfPorts(ports);
  if (!glued && !lines.length) {
    for (const table of ["mainboard_power", "mainboard_fan"])
      context.issue(table, "the internal connectors are not stated");
  }
  return headers;
}

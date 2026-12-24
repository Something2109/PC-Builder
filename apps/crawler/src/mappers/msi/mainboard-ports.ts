import { ExternalPorts } from "@pc-builder/shared/interface";

import { analogDisplayPort, audioPort, button, ps2Port } from "../core/names";
import { RecordReader } from "../core/reader";
import { MapContext } from "../core/types";
import { displayPort, ethernetSpeed, hdmi, usbGeneration } from "../core/values";
import { portRow } from "./common";
import { UsbPorts } from "./mainboard-usb";

const { Ethernet } = ExternalPorts.Network;
const { USB } = ExternalPorts.Peripheral;

const BACK_PANEL_KEYS = ["Back panel ports", "Back panel Connectors"];
const GRAPHICS_KEYS = ["Onboard Graphics", "Onbaord Graphics"];

/** The labels of the picture of the back panel, without counts. */
export function backPanelLabels(record: RecordReader): string[] {
  const listed = record.lines(...BACK_PANEL_KEYS);
  // Some pages (also) have the whole list as the name of an empty attribute
  const keys = Object.keys(record.raw).filter((key) => key.trim().split("\n").length > 4);
  record.ignore(...keys);
  if (listed.length) return listed;
  return (keys[0] ?? "")
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

/** `HDMI™ 2.1 with HDR port`; `HDMI™Support HDMI™ 1.4`; `DisplayPortSupports DP1.4`. */
const displayVersion = (text: string, name: "hdmi" | "dp") => {
  const pattern =
    name === "hdmi"
      ? /HDMI(?:™|TM)*\s*(\d\.\d[ab]?)(?:\s*\/\s*(\d\.\d))?/i
      : /(?:DisplayPort|DP)\s*(\d\.\d[ab]?)/i;
  const [, first, second] = text.match(pattern) ?? [];
  return second && second > first ? second : first;
};

function displayPorts(record: RecordReader, labels: string[], context: MapContext) {
  const text = record.text(...GRAPHICS_KEYS)?.replace(/\n(?=x DisplayPort)/, "\n1");
  const isDisplay = /HDMI|Display ?Port|\bVGA\b|\bDVI/i;
  if (!text) {
    const label = labels.find((line) => isDisplay.test(line) && !/input|Type-C/i.test(line));
    if (label) context.issue("external_ports", "the display ports are not counted", label);
    return [];
  }
  const items = text
    .replace(/\n/g, " ")
    .split(/(?=\d ?x (?:x )?(?:HDMI|Display|Type-C|VGA|DVI|LVDS|cmsfront|Thunder))/);
  return items.flatMap((item) => {
    const [, count, body] = item.match(/^(\d) ?x (.*)/) ?? [];
    // The Type-C and Thunderbolt outputs are USB ports, LVDS is a connector on the board
    if (!count || /^(?:Type-C|Thunder|LVDS)/i.test(body)) return [];

    // `1x HDMI™ | 1x VGA | Support HDMI™ 1.4`
    const isHdmi = /^(?:x )?HDMI/i.test(body);
    if (isHdmi || /^Display ?Port/i.test(body)) {
      const name = isHdmi ? "hdmi" : "dp";
      const version =
        displayVersion(body, name) ??
        labels.map((label) => displayVersion(label, name)).find(Boolean) ??
        (/^\W*HDMI\W*$/i.test(body) ? displayVersion(text.split("Support")[1], name) : undefined);
      const port = isHdmi ? hdmi(version) : displayPort(version);
      if (!port) {
        const reason = `the version of the ${isHdmi ? "HDMI" : "DisplayPort"} is not stated`;
        context.issue("external_ports", reason, item.trim());
      }
      return portRow(port, Number(count));
    }
    // A `VGA connector` is a header of the board
    if (/^VGA connector/i.test(body)) return [];
    const analog = analogDisplayPort(body);
    if (!analog) context.issue("external_ports", "unknown display port", item.trim());
    return portRow(analog, Number(count));
  });
}

function networkPorts(record: RecordReader, labels: string[], context: MapContext) {
  // `2.5SGbps` is a typo; the notes say what the controller does not support
  const items = record
    .lines("LAN")
    .flatMap((line) => line.replace("SGbps", "Gbps").replace("-Gigabit", " Gigabit").split(/ \+ /))
    .filter((line) => !/doesn.t support/i.test(line));
  return items.flatMap((item) => {
    // An add-in card in the box is not a port of the board
    if (/LAN card/i.test(item)) return [];
    const count = Number(item.match(/^(\d) ?x /)?.[1] ?? 1);
    const labelled = [...new Set(labels.filter((label) => /LAN/.test(label)).map(ethernetSpeed))];
    const speed =
      ethernetSpeed(item.replace(/RTL\w+|I\d+-?\w*/g, "")) ??
      (items.length === 1 && labelled.length === 1 ? labelled[0] : undefined);
    if (!speed) context.issue("external_ports", "the speed of the LAN port is not stated", item);
    return portRow(speed && Ethernet.toString(speed, "RJ45"), count);
  });
}

function thunderboltPorts(record: RecordReader, usb: string | undefined) {
  return record.match(/thunderbolt/i).flatMap(({ text }) => {
    const [, count, version] = text.match(/(\d)x Thunderbolt\s*(?:™|TM)?\s*(\d)/i) ?? [];
    // The USB list of the pages with Thunderbolt 3 already has its ports
    if (!count || (version === "3" && /Thunderbolt/i.test(usb ?? ""))) return [];
    return version === "4" ? portRow(USB.toString("4", "Type-C"), Number(count)) : [];
  });
}

function rearUsbPorts(ports: UsbPorts[], labels: string[], context: MapContext) {
  if (ports.length === 0 && labels.some((label) => /^USB/i.test(label))) {
    context.issue("external_ports", "the USB ports of the back panel are not counted");
  }
  return ports
    .filter(({ place }) => place === "rear")
    .flatMap(({ generation, connector, count, text }) => {
      const types = labels
        .filter((label) => usbGeneration(label) === generation)
        .map((label) =>
          /Type[- ]?A ?[+/&]/i.test(label) ? undefined : label.match(/Type[- ]?[AC]/i)
        )
        .map((type) => type?.[0].replace(" ", "-"));
      const [labelled] = new Set(types).size === 1 ? types : [];
      const type = connector ?? USB.Connector.options.find((option) => option === labelled);
      if (!type) context.issue("external_ports", "the type of the USB ports is not stated", text);
      return portRow(type && USB.toString(generation, type), count);
    });
}

/** What has no column: the antennas, the unnamed audio jacks, and special ports. */
const OTHER_LABELS =
  /wi-?fi|wireless|audio|DC-In|COM port|serial port|smart button|M-VISION|DisplayPort Input/i;
/** The labels counted from the other attributes. */
const COUNTED_LABELS =
  /^USB|^5Gbps|^10Gbps|^20Gbps|thunderbolt|LAN|HDMI|display ?port|VGA|DVI|chipset|threadripper|^\d ?x USB/i;

function labelledPorts(labels: string[], context: MapContext) {
  const single = labels.some((label) => /^keyboard$/i.test(label));
  return labels.flatMap((label) => {
    const rows = [];
    for (const name of label.match(/clear cmos|flash bios/gi) ?? [])
      rows.push(...portRow(button(`${name} button`)));

    if (/keyboard|mouse|PS\/2/i.test(label)) {
      const text = /GAMING Device/i.test(label) ? "PS/2 combo" : `PS/2 ${label}`;
      rows.push(...portRow(ps2Port(single || label.length < 60 ? text : "PS/2 combo")));
    }
    if (/S\/PDIF|mic-in|line-out/i.test(label)) {
      const name = audioPort(label);
      if (!name) context.issue("external_ports", "the type of the S/PDIF is not stated", label);
      rows.push(...portRow(name));
    }
    if (!rows.length && !/S\/PDIF/i.test(label)) {
      if (!OTHER_LABELS.test(label) && !COUNTED_LABELS.test(label))
        context.issue("external_ports", "unknown port", label);
    }
    return rows;
  });
}

export function externalPorts(record: RecordReader, usb: UsbPorts[], context: MapContext) {
  const labels = backPanelLabels(record);
  return [
    ...networkPorts(record, labels, context),
    ...rearUsbPorts(usb, labels, context),
    ...thunderboltPorts(record, record.text("USB")),
    ...displayPorts(record, labels, context),
    ...labelledPorts(labels, context),
  ];
}

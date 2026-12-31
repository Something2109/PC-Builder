import { ExternalPorts } from "@pc-builder/shared/interface";

import { RecordReader } from "../core/reader";
import { MapContext } from "../core/types";
import { usbGeneration } from "../core/values";

type Generation = ExternalPorts.Peripheral.USB.Generation;
type Connector = ExternalPorts.Peripheral.USB.Connector;

export type UsbPorts = {
  generation: Generation;
  /** Undefined when the page does not tell the type of the ports. */
  connector?: Connector;
  count: number;
  place: "rear" | "front";
  text: string;
};

const USB_NAME =
  /^USB ?(?:\d+(?:\.\d+)? ?[GM]b(?:ps|\/s|it)|[\d.]*(?: ?Gen ?\d(?:x\d)?)?(?: ?\((?:Super|High)[^)]*\))?(?: ?\d+(?:\.\d+)? ?[GM]b(?:ps|\/s|it))?)/i;

/** The generation of `USB 3.2 Gen2x2 (SuperSpeed USB 20Gbps) Type-C port`, without the rest. */
export const usbName = (text: string) => usbGeneration(text.match(USB_NAME)?.[0]);

function connectorType(text: string): Connector | undefined {
  if (/Type[- ]?A ?[+&/] ?(?:Type|C\b)/i.test(text)) return undefined;
  const type = text.match(/Type[- ]?([AC])\b/i)?.[1].toUpperCase();
  if (type) return `Type-${type}` as Connector;
  return /USB-C\b/i.test(text) ? "Type-C" : undefined;
}

const placeOf = (text: string): UsbPorts["place"] | undefined =>
  /back\s*(?:panel|channel)|\(rear\)/i.test(text)
    ? "rear"
    : /internal|\(front\)/i.test(text)
      ? "front"
      : undefined;

/** `4x USB 2.0 (Rear)4x USB 2.0 (Front)2x USB 5Gbps Type A (Front)...` */
function placedPorts(text: string) {
  const ports: (Omit<UsbPorts, "generation"> & { generation?: Generation })[] = [];
  for (const [item, count, name, place] of text.matchAll(
    /(\d+)x (USB [^()]*?)(?: ports?)? \((Rear|Front)\)/gi
  )) {
    // Some pages list the same `USB 2.0` and `USB 2.0 ports` twice
    if (/ports? \(/.test(item) && text.replace(item, "").includes(item.replace(/ ports?/, "")))
      continue;
    const generation = usbGeneration(name.replace(/ ?Type ?[AC]/i, ""));
    ports.push({
      generation,
      connector: connectorType(name),
      count: Number(count),
      place: /rear/i.test(place) ? "rear" : "front",
      text: item,
    });
  }
  return ports;
}

/** The parts of `(2 Type-A ports on the back panel, and 2 ports through the internal connector)`. */
function split(item: string, total: number) {
  const inner = item.match(/(?:[([]|,)\s*(?:\d+x? )[^]*$/)?.[0];
  const segments = [...(inner ?? "").matchAll(/(\d+)x? ((?:Type|ports?\b)[^\d]*)/gi)].map(
    ([text, count]) => ({ text, count: Number(count) })
  );
  if (segments.length) return segments;
  if (total === 2 && /Type-?A ?[+&] ?Type-?C/i.test(item)) {
    return ["Type-A", "Type-C"].map((text) => ({ text, count: 1 }));
  }
  return [{ text: item, count: total }];
}

/** `6x USB 3.2 Gen 1 5Gbps ports (4 Type-A ports on the back panel, 2 ports through ...)`. */
function describedPorts(text: string, context: MapContext) {
  return text
    .replace(/\s+/g, " ")
    .replace(/ (\([^)]*Gen AMD[^)]*\)) or USB .*?\([^)]*Gen AMD[^)]*\)(?= ports)/gi, "")
    .split(/(?=(?<!\d)\d+ ?x? USB ?\d)/i)
    .flatMap((part) => {
      const [, count, item] = part.match(/^(\d+) ?x? (USB.*)/i) ?? [];
      if (!count) return [];
      const name = item.match(USB_NAME)?.[0] ?? "";
      const generation = usbName(item);
      const rest = item
        .slice(name.length)
        .replace(/USB [\d.]+(?: Gen ?\d(?:x\d)?)?(?: \d+Gbps)?/gi, "")
        .replace(/\(\s*\(/, "(");
      const segments = split(rest, Number(count));
      if (segments.reduce((total, segment) => total + segment.count, 0) !== Number(count)) {
        context.issue("external_ports", "the USB ports do not add up", part);
        return [];
      }
      return segments.map((segment) => ({
        generation,
        connector: connectorType(segment.text) ?? connectorType(rest.split(/[([]/)[0]),
        count: segment.count,
        place: placeOf(segment.text) ?? placeOf(rest),
        text: part.trim(),
      }));
    });
}

/** The USB ports of the board: at the back, and in front through the internal headers. */
export function usbPorts(record: RecordReader, context: MapContext): UsbPorts[] {
  // Two pages (also) have this text as the name of an empty attribute
  const keys = Object.keys(record.raw).filter((key) => /\d ?x USB.*\n[^]*back panel/i.test(key));
  const text = record.text("USB") ?? keys.join("\n");
  const ports = /\((?:Rear|Front)\)/.test(text) ? placedPorts(text) : describedPorts(text, context);

  return ports.flatMap(({ generation, connector, place, ...port }) => {
    if (!generation || !place) {
      const reason = generation ? "the place of the ports is not stated" : "unknown USB generation";
      context.issue("external_ports", reason, port.text);
      return [];
    }
    // There are no USB 2.0 Type-C ports on these boards, and the pages only say `USB 2.0`
    const type = connector ?? (generation === "2.0" ? ("Type-A" as const) : undefined);
    return [{ ...port, generation, place, connector: type }];
  });
}

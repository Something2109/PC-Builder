import { ExternalPorts, InternalConnectors } from "@pc-builder/shared/interface";

import { fanHeader, powerConnector } from "../core/names";
import { MapContext } from "../core/types";
import { generation, isUsb } from "./mainboard-ports";
import { Item } from "./split";

type FanRow = {
  type: InternalConnectors.Fan.Type;
  connector: InternalConnectors.Fan.Connector;
  count: number;
};
type PowerRow = { type: InternalConnectors.Power.Mainboard; count: number };
type StorageRow = { form_factor: "M.2 PCIe" | "SATA" | "U.2"; count: number };
type UsbRow = {
  generation: ExternalPorts.Peripheral.USB.Generation;
  connector: "Type-A" | "Type-C";
  count: number;
};

export type Headers = { fans: FanRow[]; power: PowerRow[]; storage: StorageRow[]; usb: UsbRow[] };

const FAN =
  /^(?:\d-pin )?(?:\w+[ _]){0,3}(?:Fan|[\w.]*_FAN|M\.2 Fan|AIO[ _]Pump|W_PUMP\+?|Water Pump)(?![a-z])/i;
const POWER =
  /^(?:\d+-pin ?.*(?:Power|Graphics Card).{0,10} connect|Graphics Card High|PSU Power|EZ Plug|SATA power)/i;

function fan({ text, count }: Item): FanRow | string {
  const type = fanHeader(text.replace(/(?:Power|Storage) related.*/i, ""));
  if (!type) return "no matching fan type";
  const pins = text.match(/\b([34])\s*-?\s*pin/i)?.[1];
  if (!pins) return "pins of the fan header not told";
  return { type, connector: pins === "3" ? "3 pin" : "4 pin", count };
}

function power(text: string): InternalConnectors.Power.Mainboard[] {
  // `PSU Power Connector (24-pin ATX power connector + 8-pin ATX 12V power connector)`
  const names = text.split(/ \+ (?=\d-pin)/).map((part) =>
    // The EATX 8V of a few pages is a typo of 12V
    powerConnector(part.replace(/Storage related.*/i, ""), /ATX/.test(part) ? "cpu" : undefined)
  );
  return InternalConnectors.Power.Mainboard.options.filter((option) => names.includes(option));
}

/** One count per header, whatever the number of ports behind it. */
function usbHeader({ text, count }: Item, usbList: string): UsbRow | string {
  if (/^USB Type-C|^(?:Intel )?Thunderbolt/i.test(text)) return "not a USB header";
  const speed = generation(text);
  if (!speed) return "unknown USB generation";
  // The front panel connector (20 pin) of the 10 and 20 Gbps ports is the one of a Type-C port
  const front = (list: string) => /Type\s*-?\s*C|front panel connector|20-pin/i.test(list);
  const listed = usbList.match(/USB 3\.2 Gen 2 front panel connector/i)?.[0] ?? "";
  if (front(text) || (generation(listed) === speed && !/header|support/i.test(text))) {
    return { generation: speed, connector: "Type-C", count };
  }
  if (/header|support(?:s|\(s\))? additional/i.test(text)) {
    // `1 x USB 2.0 10-1pin header + 1 USB 2.0 4pin header`
    const extra = Number(text.match(/header \+ (\d) USB 2\.0 \dpin header/i)?.[1] ?? 0);
    return { generation: speed, connector: "Type-A", count: count + extra };
  }
  return "kind of USB header not told";
}

/** The items the previous one is about: `1 x DIMM.2 slot supports 2 x M.2 slots`, `SATA Express compatible with 2 x SATA`. */
const introduces = (text?: string) =>
  /(?:supports?(?: additional)?|compatible with)$/i.test(text ?? "");

/** Read the headers of the board. The buttons, RGB, audio, TPM... headers have no column. */
export function internalHeaders(items: Item[], usbList: string, context: MapContext): Headers {
  const result: Headers = { fans: [], power: [], storage: [], usb: [] };

  items.forEach((item, index) => {
    const { text, count } = item;
    if (introduces(items[index - 1]?.text)) return;
    const issue = (field: string, reason: string) =>
      context.issue(field, reason, `${count} x ${text}`);

    if (FAN.test(text)) {
      const row = fan(item);
      if (typeof row === "string") issue("mainboard_fan", row);
      else result.fans.push(row);
    } else if (POWER.test(text)) {
      const types = power(text);
      if (types.length > 0) result.power.push(...types.map((type) => ({ type, count })));
      else issue("mainboard_power", "no matching connector");
    } else if (isUsb(text)) {
      // The control header of a Thunderbolt or USB4 expansion card is not a USB one
      if (/^(?:Thunderbolt|USB4).*header/i.test(text)) return;
      const row = usbHeader(item, usbList);
      if (typeof row === "string") issue("mainboard_usb", row);
      else result.usb.push(row);
    } else if (/^M\.2 (?:slot|socket)/i.test(text)) {
      if (!/Key E|E key|Wi-?Fi/i.test(text))
        result.storage.push({ form_factor: "M.2 PCIe", count });
    } else if (/^SATA \d(?:\.\d)? ?Gb/i.test(text)) {
      result.storage.push({ form_factor: "SATA", count });
    } else if (/^U\.2/i.test(text)) {
      result.storage.push({ form_factor: "U.2", count });
    } else if (/^(?:SlimSAS|SATA Express|DIMM\.2|Gen-Z\.2)/i.test(text)) {
      issue("mainboard_storage", "no matching connector");
    }
  });
  return result;
}

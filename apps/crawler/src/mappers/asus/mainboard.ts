import { Infos, Products } from "@pc-builder/shared/part";

import { accessory } from "../core/accessory";
import { RecordReader } from "../core/reader";
import { MapContext, MapperSource, RecordMapper } from "../core/types";
import { chipset, mainboardFormFactors, memoryType, ramFormFactor, socket } from "../core/values";
import { basics, parsed, readItems, tidy, unrepeated } from "./common";
import { Headers, internalHeaders } from "./mainboard-headers";
import { isUsb, PortRow, rearPorts } from "./mainboard-ports";
import { expansionSlots, shuffledSlots } from "./mainboard-slots";
import { splitItems } from "./split";

/** `Socket 1200`, `Socket 11519th Gen`, `Socket 2011-v3` and `SocketTR4`, besides the usual names. */
function cpuSocket(text: string): string | undefined {
  const [, number, revision] = text.match(/Socket ?(\d{4})(?=9th|\D|$)(?:-v(\d))?/i) ?? [];
  if (number) return revision ? `LGA${number}-${revision}` : `LGA${number}`;
  return socket(text.replace(/Socket(?=s?TR)/gi, "Socket "));
}

function spec(record: RecordReader, context: MapContext) {
  const cpu = tidy(record.text("CPU", "Processor / System Bus"));
  const memory = tidy(record.text("Memory"));
  const chip = record.text("Chipset", "Core Logic");
  const form = tidy(record.text("Form Factor"));
  const slots = [...memory.matchAll(/(?<!\d)(\d{1,2}) ?x (?:SO-)?DIMM|Total Slots : (\d+)/gi)].map(
    (match) => Number(match[1] ?? match[2])
  );
  if (new Set(slots).size > 1) context.issue("mainboard_spec.ram_slot", "several counts", memory);
  const soldered = /onboard/i.test(cpu);

  return {
    form_factor: parsed(mainboardFormFactors(form)[0], form, "mainboard_spec.form_factor", context),
    socket: soldered
      ? undefined
      : parsed(cpuSocket(cpu), cpu, "mainboard_spec.socket", context, "socket not told"),
    chipset: parsed(chipset(tidy(chip)), chip, "mainboard_spec.chipset", context),
    ram_form_factor: ramFormFactor(memory),
    ram_interface: parsed(memoryType(memory), memory, "mainboard_spec.ram_interface", context),
    ram_slot: slots.length > 0 ? Math.max(...slots) : undefined,
  };
}

/** `Total supports 4 x M.2 slots and 6 x SATA 6Gb/s ports`. */
function storageTotals(text: string) {
  const [, m2, sata] =
    text.match(/(?:Total|^) ?supports? (?:(\d+) ?x M\.2 slots?)?(?: ?and )?(?:(\d+) ?x SATA)?/i) ??
    [];
  return { m2: Number(m2 ?? 0), sata: Number(sata ?? 0) };
}

/** The connectors on the board are counted; the totals also count those of the bundled cards. */
function storage({ storage: rows }: Headers, text: string, context: MapContext) {
  const totals = storageTotals(text);
  const missing = (form_factor: "M.2 PCIe" | "SATA", total: number) => {
    const count = rows
      .filter((row) => row.form_factor === form_factor)
      .reduce((sum, row) => sum + row.count, 0);
    if (total && count > total) {
      const reason = `${count} ${form_factor} connectors for a total of ${total}`;
      context.issue("mainboard_storage", reason, text.slice(0, 100));
    }
    return !count && total ? [{ form_factor, count: total }] : [];
  };
  return [...rows, ...missing("M.2 PCIe", totals.m2), ...missing("SATA", totals.sata)];
}

function ports(record: RecordReader, context: MapContext): PortRow[] {
  const back = record.text("Back Panel I/O Ports", "Back I/O Ports");
  const usbText = unrepeated(tidy(record.text("USB", "USB Ports")));
  const [rear] = usbText.match(/Rear USB.*?(?=Front USB|$)/i) ?? [];
  const usb = splitItems(rear ?? usbText).items.filter(
    ({ text }) => !/header|connector/i.test(text)
  );
  const lan = tidy(record.text("Ethernet", "LAN", "Networking"));
  const graphics = tidy(record.text("Graphics", "Graphic"));
  const hints = { usb, lan, graphics };

  // The last port of some lists has no count
  const text = tidy(back).replace(/(?<! x )(?=Anti-surge .{0,8}LAN)/g, "1 x ");
  const { items } = readItems(record, text, "external_ports", context);
  if (items.length === 0) {
    context.issue("external_ports", "no list of the rear ports: only the USB and LAN are known");
    return rearPorts(rear ? [...usb, ...splitItems(lan).items] : [], hints, context);
  }

  const total = Number(rear?.match(/Total\s*(\d+)/i)?.[1] ?? 0);
  const count = items.filter((item) => isUsb(item.text)).reduce((sum, item) => sum + item.count, 0);
  if (total && total !== count) {
    context.issue("external_ports", `${count} rear USB ports for a total of ${total}`, rear);
  }
  return rearPorts(items, hints, context);
}

const map: RecordMapper = (record, context) => {
  const internal = record.text("Internal I/O Connectors", "Internal I/O Ports", "On Board I/O");
  // Expansion cards, and pages without any specification
  if (!internal && !record.text("CPU")) {
    record.ignore(/./);
    const spec = record.text("Spec");
    return accessory(basics(record), {
      interface: record.text("Interface") ?? spec,
      controller: record.text("Chipset") ?? spec?.match(/^Chipset(.*?)Controller/)?.[1],
    });
  }
  record.ignore(
    "Note",
    /^(?:News|Audio|Special Features|Software Features|Remote Management|BIOS|Manageability)/i,
    /^(?:Accessories|Operating System|Wireless|Bluetooth|Multi-GPU|ASUS Special|ROG Exclusive)/i,
    /^(?:Support Disc|Management Solution|Intel. Optane|Thunderbolt|Weight|Environment|Dimensions)/i
  );

  const headers = internalHeaders(
    readItems(record, internal, "mainboard", context).items,
    tidy(record.text("USB", "USB Ports")),
    context
  );
  const slots = readItems(record, record.text("Expansion Slots"), "mainboard_pcie", context);
  const part = basics(record, Products.MAIN);
  const main = spec(record, context);
  const shuffled =
    /rog\.asus\.com/.test(part.url ?? "") && record.text("Back I/O Ports") !== undefined;

  return {
    ...part,
    [Infos.MAIN_SPEC]: main,
    [Infos.MAIN_POWER]: headers.power,
    [Infos.MAIN_PCIE]: (shuffled ? shuffledSlots : expansionSlots)(
      slots,
      context,
      main?.chipset ?? undefined
    ),
    [Infos.MAIN_STORAGE]: storage(headers, tidy(record.text("Storage")), context),
    [Infos.MAIN_USB]: headers.usb,
    [Infos.MAIN_FAN]: headers.fans,
    [Infos.EXTERNAL_PORTS]: ports(record, context),
  };
};

/** Two crawls of the same pages; each has a few boards the other misses. */
const source = (file: string): MapperSource => ({ file, product: Products.MAIN, map });

export default [
  source("parts/odinapiasus/mainboard.json"),
  source("parts/odinapiasus/mainboard2.json"),
];

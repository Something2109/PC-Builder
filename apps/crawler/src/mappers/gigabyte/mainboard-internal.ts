import { ExternalPorts, InternalConnectors } from "@pc-builder/shared/interface";

import { fanHeader, fanPins } from "../core/names";
import { MapContext } from "../core/types";
import { isFootnote, Item, joinLines, splitItems, tidy, toItem } from "./mainboard-items";
import { usbItem } from "./mainboard-usb";

type Power = InternalConnectors.Power.Mainboard;
type Storage = InternalConnectors.Storage;
type Fan = InternalConnectors.Fan.Type;
type Pins = InternalConnectors.Fan.Header;
type StorageTotals = { [name in Storage]?: number };

export type InternalRows = {
  power: { type: Power; count: number }[];
  fan: { type: Fan; connector: Pins; count: number }[];
  storage: { form_factor: Storage; count: number }[];
  usb: {
    generation: ExternalPorts.Peripheral.USB.Generation;
    connector: ExternalPorts.Peripheral.USB.Connector;
    count: number;
  }[];
};

/** The rows of one item, or why it has none; `ignored` when no table is about such a thing. */
type Outcome =
  | ({ kind: "rows" } & Partial<InternalRows>)
  | { kind: "issue"; field: string; reason: string }
  | { kind: "ignored" };

const IGNORED: Outcome = { kind: "ignored" };
const issue = (field: string, reason: string): Outcome => ({ kind: "issue", field, reason });

const POWER: [RegExp, Power][] = [
  [/^24-pin\b.*ATX.*power/i, "ATX Main 20 + 4 pin"],
  [/^(?:20-pin ATX|ATX 20-pin).*power/i, "ATX Main 20 pin"],
  [/^8-pin ATX 12V(?: CPU)? power/i, "ATX 12V 4 + 4 pin"],
  [/^4-pin ATX 12V power|^ATX 4-pin 12V/i, "ATX 12V 4 pin"],
  [/^6-pin OC_PEG power/i, "PCIe 6 pin"],
];

/** Power inputs without a value in the schema, or without their number of pins. */
const OTHER_POWER =
  /^2-pin power|^(?:\d-pin )?(?:ATX(?: 12V)?|PCI-?e(?: 12V)?|OC[_ ]PEG|PEG|VGA_PW|external|DC[\s-]In)\b.*power|^8-pin ATX 12V GPU|^6-pin ATX 12V/i;

const STORAGE: [RegExp, Storage][] = [
  [/^(?:mSATA|mini PCIe\/mSATA)\b/i, "mSATA"],
  [/^M\.2 (?:Socket 3 |PCIe )?connector(?!s? support)/i, "M.2 PCIe"],
  [/^U\.2 connector/i, "U.2"],
  [/^SAS \dGb\/s connector/i, "SAS"],
  [/^(?:SATA(?:II)?|S-ATA|Serial[\s-]?ATA)\b(?!\s*(?:express|power|DOM|SGPIO|detection))/i, "SATA"],
  [/^IDE\b(?! ?1 and)|\bIDE\b.*(?:port|connect)|^U(?:ltra)?\s?DMA|^ATA ?\d+/i, "PATA"],
];

/** Drive connectors without a value in the schema. */
const OTHER_STORAGE = /^SATA Express|^slimSAS|^SCSI|^FDD|floppy|^HDD\b/i;

/** Headers, buttons, jumpers and sockets for which there is no table. */
const NO_TABLE = new RegExp(
  [
    /audio|front panel|LED|TPM|trusted platform|S\s*\/?\s*P[\s/-]*DIF|speaker|buzzer|microphone/,
    /serial|\bCOM|parallel|LPT|1394|game|joystick|IrDA|\bIR\b|PS\/2|RJ-?45|HDMI|D-Sub|VGA/,
    /jumper|button|switch|measure|temp|noise|intrusion|instrusion|battery|debug|wake|WOL/,
    /\bCD\b|CD[\s-]?in|\bCI\b|AUX|SUR|TV[\s-]?out|line-?(?:in|out)|\bMIC\b/,
    /LVDS|flat panel|backlight|LCD|MON_SW|volume|smart card|memory stick|SIM\b|NFC/,
    /SMB|GPIO|I2C|PMBUS|IPMB|UART|SMD_VMD|VROC|power information|SATA (?:power|DOM|SGPIO|detect)/,
    /thunderbolt|THB|TBT|add-in card|D\.P\.S|slot|armor power|module|GBT standard|^connectors?$/,
    /ACPI|OC (?:Panel|Touch)|^Supported on/,
  ]
    .map((pattern) => pattern.source)
    .join("|"),
  "i"
);

function usbHeader({ count = 1, text }: Item, usbCell: string): Outcome {
  const typeC = /type-?c/i.test(text);

  // `1 x USB 3.2 Gen 1 port` is a port soldered on the board, except for the front Type-C one
  const isPort = /\bports?\b/i.test(text) && !/header|connector|cable|supports? \d/i.test(text);
  if (
    isPort &&
    !(
      typeC &&
      !/DisplayPort/i.test(text) &&
      /Type-C[^\n]*internal USB (?:header|connector)/i.test(usbCell)
    )
  ) {
    return issue("mainboard_usb", "port on the board, not a header");
  }
  const generation = usbItem(text, usbCell);
  if (!generation) return issue("mainboard_usb", "USB speed not stated");

  // `8 x USB 2.0/1.1 connectors (support 4 ports by cable)`: a header has one or two ports
  const ports = Number(
    text.match(/(?<![\d.])(\d+) (?:USB \S+ (?:\d\.\d )?)?(?:ports|connectors via)/i)?.[1] ??
      Infinity
  );
  return {
    kind: "rows",
    usb: [
      {
        generation,
        connector: typeC ? "Type-C" : "Type-A",
        count: ports < count ? Math.ceil(ports / 2) : count,
      },
    ],
  };
}

function classify(item: Item, usbCell: string): Outcome {
  const { count = 1, text } = item;

  if (/extension cable header/i.test(text)) {
    if (/USB/i.test(text)) return issue("mainboard_usb", "header of an extension cable");
    return /fan/i.test(text) ? issue("mainboard_fan", "header of an extension cable") : IGNORED;
  }
  const power = POWER.find(([pattern]) => pattern.test(text))?.[1];
  if (power) return { kind: "rows", power: [{ type: power, count }] };
  if (OTHER_POWER.test(text)) return issue("mainboard_power", "no matching power connector");

  if (/\bfans?\b/i.test(text)) {
    const type = fanHeader(text);
    const connector = fanPins(text);
    if (!type || !connector) return issue("mainboard_fan", "no matching fan type");
    return { kind: "rows", fan: [{ type, connector, count }] };
  }
  if (/jumpers? for/i.test(text)) return IGNORED;
  if (/^(?:\d ?ports |onboard )?USB/i.test(text)) {
    return usbHeader(
      { count: item.count, text: text.replace(/^(?:\d ?ports|onboard) /i, "") },
      usbCell
    );
  }

  if (OTHER_STORAGE.test(text)) return issue("mainboard_storage", "no matching drive connector");
  const storage = STORAGE.find(([pattern]) => pattern.test(text))?.[1];
  if (storage) return { kind: "rows", storage: [{ form_factor: storage, count }] };

  return NO_TABLE.test(text) ? IGNORED : issue("mainboard_storage", "unknown connector");
}

/** The drive connectors of "Storage Interface", which lists the same ones chip by chip. */
export function storageInterface(lines: string[]) {
  const totals: StorageTotals = {};
  const seen = new Set<string>();
  let sataOnly = 0;

  for (const line of joinLines(lines)) {
    if (isFootnote(line)) continue;
    const { count = 1, text } = toItem(line);
    if (/eSATA|SATA.*back panel/i.test(text) || OTHER_STORAGE.test(text)) continue;
    const kind = STORAGE.find(([pattern]) => pattern.test(text))?.[1];
    if (!kind) continue;

    // Some AMD boards repeat a slot for each family of processors
    const id = text.match(/\((M2\w+)\)/)?.[1];
    if (id && seen.has(id)) continue;
    if (id) seen.add(id);

    totals[kind] = (totals[kind] ?? 0) + count;
    if (kind === "M.2 PCIe" && /SATA SSD support/i.test(text)) sataOnly += count;
  }
  return { totals, sataOnly };
}

/** `ATX power connector and ATX 12V connector`, in the "Power" cell of the oldest boards. */
function oldPower(lines: string[], context: MapContext): InternalRows["power"] {
  const line = lines.map(tidy).find((text) => /^ATX.*power connector/i.test(text));
  if (!line) return [];

  const parts = line.split(/\s*(?:,|\band\b)\s*/i);
  const rows = parts.flatMap((part) => {
    const type = POWER.find(([pattern]) => pattern.test(part))?.[1];
    return type ? [{ type, count: 1 }] : [];
  });
  if (rows.length < parts.length) {
    context.issue("mainboard_power", "number of pins not stated", line);
  }
  return rows;
}

export type InternalCells = {
  internal: string[];
  storage: string[];
  usb: string[];
  power: string[];
};

/**
 * "Internal I/O Connectors" lists every connector of the board once and feeds the four tables.
 * "Storage Interface" describes the drive connectors again: it only tells the M.2 slots that take
 * SATA drives alone, and completes the first cell, which leaves out the M.2 slots on some pages.
 */
export function internalConnectors(cells: InternalCells, context: MapContext): InternalRows {
  const result: InternalRows = { power: [], fan: [], storage: [], usb: [] };
  const usbCell = cells.usb.map(tidy).join("\n");

  for (const item of splitItems(cells.internal)) {
    const outcome = classify(item, usbCell);
    const label = `${item.count === undefined ? "" : `${item.count} x `}${item.text}`;
    if (outcome.kind === "issue") context.issue(outcome.field, outcome.reason, label);
    if (outcome.kind !== "rows") continue;
    result.power.push(...(outcome.power ?? []));
    result.fan.push(...(outcome.fan ?? []));
    result.storage.push(...(outcome.storage ?? []));
    result.usb.push(...(outcome.usb ?? []));
  }
  if (result.power.length === 0) result.power = oldPower(cells.power, context);

  const { totals, sataOnly } = storageInterface(cells.storage);
  for (const form_factor of InternalConnectors.Storage.Options) {
    const count = totals[form_factor];
    const listed = result.storage.some((item) => item.form_factor === form_factor);
    if (count && !listed) result.storage.push({ form_factor, count });
  }
  if (sataOnly > 0) {
    context.issue("mainboard_storage", "M.2 slot for SATA drives only", `${sataOnly} x M.2`);
    result.storage = result.storage.flatMap((item) => {
      const count = item.form_factor === "M.2 PCIe" ? item.count - sataOnly : item.count;
      return count > 0 ? [{ ...item, count }] : [];
    });
  }
  return result;
}

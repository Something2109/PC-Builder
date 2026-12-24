import { InternalConnectors } from "@pc-builder/shared/interface";

import { chipsetPcieVersion, FROM_CHIPSET } from "../core/pcie";
import { MapContext } from "../core/types";
import { isFootnote, joinLines, toItem } from "./mainboard-items";

type Controller = InternalConnectors.PCIe.Controller;
type Width = InternalConnectors.PCIe.Width;

type Slot = {
  count: number;
  /** `PCIEX8_1` is `8_1`. */
  ids: string[];
  width: Width;
  /** The lanes in use: `x16 slot, running at x4` has 4. */
  lanes: number;
  controller?: Controller;
  version?: number;
  /** The slot or its version refers to a footnote. */
  marked: boolean;
};

export type SlotRow = { controller: Controller; version: number; width: Width; count: number };

const NAME = String.raw`(?:PCI[\s-]*Express|PCI-?E)`;
const SLOT = new RegExp(
  String.raw`^${NAME}\s*(?:\d\.\d\s*)?x\s?(16|8|4|2|1)\s*(?:slot|\(running|\(\w*PCIE|$)`,
  "i"
);
/** Expansion connectors the database has no column for. */
const OTHER_SLOT =
  /^(?:x\s*)?(?:PCI\b(?!\s*Express|-?E)|ISA|AGP|AMR|CNR|DPS|G\.?E\.?A\.?R|(?:half size |full size )?mini[\s-]*PCI|M\.2|SIM\b)/i;
const MARK = /\)\s*(?:\*|\(note\d*\))\s*$/i;

/** `PCIe 4.0 x4`, `PCI Express 3.0` and `Gen4 x8`, but not the lanes of `PCI Express x16`. */
const highestVersion = (text: string) =>
  Math.max(
    0,
    ...[
      ...text.matchAll(
        /(?:PCI[\s-]*Express|PCIe|Gen)\s*(\d\.\d|(?<=Gen)\d)(?:\*|\(Note\))?(?:\s?\/\s?(\d\.\d))?/gi
      ),
    ].flatMap(([, first, second]) => [Number(first), Number(second ?? 0)])
  );

/** The numbers of `PCIEX1_1/PCIEX1_2`, `PCIEX16_1, PCIEX16_2` and `PCIEX8_1/2/3/4`. */
function slotIds(text: string): string[] {
  const names = [...text.matchAll(/\bPCI_?EX?_?(\d+)(?:_(\d+))?((?:\/\d(?!\d))*)/gi)];
  const ids = names.flatMap(([, width, index, more]) => [
    index ? `${width}_${index}` : width,
    ...more
      .split("/")
      .filter(Boolean)
      .map((other) => `${width}_${other}`),
  ]);
  return [...new Set(ids)];
}

/** From `CPU:`, `Integrated in the Chipset (PCIEX4):` or `..., integrated in the CPU:`. */
function controllerOf(line: string): Controller | undefined {
  const name =
    line.match(/^(CPU|Chipset|SoC|APU)\s*:?$/i)?.[1] ??
    line.match(/integrated in the (CPU|Chipset|SoC|APU)/i)?.[1];
  if (!name) return undefined;
  return /chipset/i.test(name) ? "Chipset" : "CPU";
}

/** The slots that `The PCIEX4 and all PCI Express x1 slots conform to ...` is about. */
function subjects(text: string, slots: Slot[]): Slot[] {
  const subject = text.split(/conform|support/i)[0];
  const ids = slotIds(subject);
  const lanes = new RegExp(String.raw`${NAME}\s*x\s?(\d+)`, "gi");
  const widths = [...subject.matchAll(lanes)].map(([, width]) => `x${width}`);
  if (ids.length === 0 && widths.length === 0) return slots;

  // `The PCI Express x4 slot` is the x16 slot running at x4 when there is no shorter one
  const byLanes = !slots.some((slot) => widths.includes(slot.width));
  return slots.filter((slot) => {
    if (widths.includes(byLanes ? `x${slot.lanes}` : slot.width)) return true;
    // `PCIEX1` also stands for PCIEX1_1, and a slot without a name goes by its width
    const names = slot.ids.length > 0 ? slot.ids : [slot.width.slice(1), `${slot.lanes}`];
    return names.some((name) => ids.some((id) => name === id || name.startsWith(`${id}_`)));
  });
}

/** A version that only some processors offer: the slot hangs from the processor. */
function dependsOnProcessor(line: string): { all?: true; version?: number } | undefined {
  const version = line.match(
    /(?:to support|whether) (?:PCI Express|PCIe) (\d\.\d).*(?:must install|depends on CPU)/i
  )?.[1];
  if (version) return { version: Number(version) };
  if (/PCIE Gen\.?3 is dependent on CPU/i.test(line)) return { version: 3 };
  const only = line.match(/PCIe (\d\.\d) is only supported by .*processors/i)?.[1];
  if (only) return { version: Number(only) };
  return /supported by .*processors only|support may vary by.*CPU/i.test(line)
    ? { all: true }
    : undefined;
}

function parseSlots(lines: string[], context: MapContext): Slot[] {
  const slots: Slot[] = [];
  let section: Controller | undefined;
  let current: Slot[] = [];
  let riser = false;
  let repeated = false;

  const raise = (slot: Slot, version: number) => {
    if (version) slot.version = Math.max(slot.version ?? 0, version);
  };

  // `CPU: 1 x PCI Express x16 slot`, a section and its slot on one line
  const separate = joinLines(lines).flatMap((line) =>
    line.split(/(?<=^(?:CPU|Chipset):)\s+(?=\d)/)
  );
  for (const line of separate) {
    // A table of the X299 boards follows, about the lanes left for each combination of cards
    if (/^\.s_table|OPTIMAL PERFORMANCE TOOL/i.test(line)) break;
    if (/^riser card/i.test(line)) {
      riser = true;
      continue;
    }

    const { count = 1, text } = toItem(line.replace(/^\(slot\s*\d+\)\s*/i, ""));
    const normalized = text.replace(/x 16/i, "x16");
    const width = normalized.match(SLOT)?.[1];

    if (width && repeated) continue;
    if (width) {
      if (riser) {
        context.issue("mainboard_pcie", "slot of a riser card", line);
        continue;
      }
      const ids = slotIds(text.replace(/\(?The PCI.*$|share.*$/i, ""));
      // The pages by processor repeat the same slot for each family
      const known = slots.filter((slot) => slot.ids.some((id) => ids.includes(id)));
      current = known;
      if (known.length === 0) {
        const slot: Slot = {
          count,
          ids,
          width: `x${width}` as Width,
          lanes: Number(text.match(/running at x\s?(\d+)/i)?.[1] ?? width),
          controller: controllerOf(text) ?? section,
          marked: MARK.test(text),
        };
        slots.push(slot);
        current = [slot];
      }
      current.forEach((slot) => raise(slot, highestVersion(normalized)));
      continue;
    }

    const controller = controllerOf(line);
    if (controller && !OTHER_SLOT.test(text)) {
      section = controller;
      current = [];
      continue;
    }
    if (/core x[- ]series \d+-lane processors/i.test(line)) {
      // What the processors with fewer lanes make of the same slots follows
      repeated = slots.length > 0;
      section = "CPU";
    }

    if (/conform/i.test(line)) {
      for (const slot of subjects(line, slots)) {
        raise(slot, highestVersion(line.split(/conform/i)[1]));
        slot.marked ||= MARK.test(line);
      }
      continue;
    }
    if (OTHER_SLOT.test(text)) {
      current = [];
      continue;
    }

    const processor = dependsOnProcessor(line);
    if (processor) {
      for (const slot of slots) {
        const concerned = processor.all ? slot.marked : slot.version === processor.version;
        if (concerned) slot.controller ??= "CPU";
      }
      continue;
    }
    if (!isFootnote(line)) current.forEach((slot) => raise(slot, highestVersion(line)));
  }
  return slots;
}

/** The physical slots, once each, whatever the processors make of them. */
export function pcieSlots(
  lines: string[],
  board: { chipset?: string; processor?: string },
  context: MapContext
): SlotRow[] {
  const slots = parseSlots(lines, context);
  const report = (reason: string, list: Slot[]) => {
    if (list.length === 0) return;
    const names = list.map(
      ({ count, width, version }) => `${count} x ${width}${version ? ` ${version.toFixed(1)}` : ""}`
    );
    context.issue("mainboard_pcie", reason, names.join(", "));
  };

  const unstated = slots.filter((slot) => !slot.version);
  for (const slot of unstated) {
    slot.version = chipsetPcieVersion(board.chipset, slot.lanes, board.processor);
  }
  report(
    FROM_CHIPSET,
    unstated.filter((slot) => slot.version)
  );
  report(
    "version not stated",
    unstated.filter((slot) => !slot.version)
  );
  return slots.flatMap(({ controller = "Unknown", version, width, count }) =>
    // The column is an integer: 1.0 and 1.1 are the same
    version ? [{ controller, version: Math.floor(version), width, count }] : []
  );
}

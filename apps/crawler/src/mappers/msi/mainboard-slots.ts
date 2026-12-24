import { InternalConnectors } from "@pc-builder/shared/interface";

import { chipsetPcieVersion, FROM_CHIPSET } from "../core/pcie";
import { RecordReader } from "../core/reader";
import { MapContext } from "../core/types";
import { chipset } from "../core/values";

type Controller = InternalConnectors.PCIe.Controller;
type Width = InternalConnectors.PCIe.Width;

type Slot = { name: string; controller?: Controller; version?: number };
type Group = Omit<Slot, "name"> & { text: string; count: number; width: Width; slots: Slot[] };

const NOTE =
  /\bwill\b|shar(?:e|ing)|unavailable|available only|only available|when install|depend|may vary|refer to|bandwidth/i;

function controller(text: string): Controller | undefined {
  const cpu = /fr?om (?:the )?(?:\w+ )?(?:CPU|processor)/i.test(text);
  const chipset = /fr?om (?:the )?[^()]*(?:chipset|chpiset|PCH)/i.test(text);
  if (cpu === chipset) return undefined;
  return cpu ? "CPU" : "Chipset";
}

/** The highest version of `PCIe 4.0/ 3.0`: the CPU decides which of them is used. */
function version(text: string) {
  const versions = [...text.matchAll(/\b([1-6])\.0\b/g)].map(([, value]) => Number(value));
  return versions.length ? Math.max(...versions) : undefined;
}

/** `PCI_E2, E3 and E5`, `PCI_E2 ~4`; in `PCI_E31` the last digit is a footnote. */
function slotNames(text: string) {
  const list = text.match(/^\W*(PCI_?E_?\d.*?)(?=slots?\b|support|\(|from|$)/i)?.[1] ?? "";
  const range = list.match(/(\d)\s*~\s*\D*(\d)/);
  if (range) {
    const [first, last] = [Number(range[1]), Number(range[2])];
    return Array.from({ length: last - first + 1 }, (_, index) => `E${first + index}`);
  }
  return [...list.matchAll(/E_?(\d)/gi)].map(([, index]) => `E${index}`);
}

const highest = (a?: number, b?: number) => (a && b ? Math.max(a, b) : (a ?? b));

/** The old pages: `2x PCIe x16 slots`, then lines about the slots of this group. */
function slotGroups(lines: string[]) {
  const groups: Group[] = [];
  let commonVersion: number | undefined;
  let commonController: Controller | undefined;
  let named: Slot[] = [];

  for (const line of lines) {
    const group = groups.at(-1);
    const header = line.match(/^(\d)\s*x PCIe?\b(.*?)\bx?\s*(16|8|4|1) slots?\b/i);
    if (header) {
      const [, count, versions, lanes] = header;
      const next: Group = {
        text: line,
        count: Number(count),
        width: `x${lanes}` as Width,
        version: version(versions) ?? commonVersion,
        controller: controller(line) ?? commonController,
        // `(PCI_E1 from processor, PCI_E2 from X570 chipset)`
        slots: [...line.matchAll(/PCI_E(\d) (from [^,)]*)/gi)].map(([, name, from]) => ({
          name: `E${name}`,
          controller: controller(from),
        })),
      };
      // `2x PCIe x16 slots`, `1x PCIe 3.0 x16 slot (from CPU)`: the second is one of the first
      const isMember =
        group?.width === next.width &&
        group.count > next.count &&
        !group.version &&
        !group.controller &&
        group.slots.length === 0;
      if (isMember) {
        named = Array.from({ length: next.count }, (_, index) => ({
          name: `${line} ${index}`,
          version: next.version,
          controller: next.controller,
        }));
        group.slots.push(...named);
      } else {
        groups.push(next);
        named = [];
      }
      continue;
    }

    if (/^\d\s*x\b/.test(line)) {
      // Another kind of slot: the lines after it are not about PCIe slots
      named = [];
      continue;
    }
    if (NOTE.test(line)) continue;
    if (!group) {
      if (/^AMD .*processor$/i.test(line)) commonController = "CPU";
      else if (/chipset$/i.test(line)) commonController = "Chipset";
      else commonVersion = version(line) ?? commonVersion;
      continue;
    }
    if (/^AMD .*(?:processor|chipset)$/i.test(line)) {
      commonController = /chipset/i.test(line) ? "Chipset" : "CPU";
      continue;
    }

    const names = slotNames(line);
    if (names.length) {
      named = names.map((name) => {
        const known = group.slots.find((slot) => slot.name === name);
        const slot = known ?? { name };
        if (!known) group.slots.push(slot);
        return slot;
      });
    }
    const target: (Slot | Group)[] = named.length ? named : [group];
    for (const slot of target) {
      slot.controller ??= controller(line);
      slot.version = highest(slot.version, version(line));
    }
  }
  return groups;
}

function oldSlots(lines: string[], board: string | undefined, context: MapContext) {
  return slotGroups(lines).flatMap((group) => {
    if (group.slots.length > group.count) {
      context.issue("mainboard_pcie", "more slots are named than counted", group.text);
      return [];
    }
    const rest = group.count - group.slots.length;
    const slots = [...group.slots, ...Array.from({ length: rest }, () => ({}) as Partial<Slot>)];
    const rows = slots.flatMap((slot) => {
      const row = {
        controller: slot.controller ?? group.controller ?? ("Unknown" as const),
        version: slot.version ?? group.version,
        width: group.width,
        count: 1,
      };
      if (row.version) return [row];
      const version = chipsetPcieVersion(board, Number(group.width.slice(1)));
      if (version) context.issue("mainboard_pcie", FROM_CHIPSET, group.text);
      return version ? [{ ...row, version }] : [];
    });
    if (rows.length < slots.length)
      context.issue("mainboard_pcie", "the version of a slot is not stated", group.text);
    return rows;
  });
}

/**
 * The new pages count the slots by size and then list them with the lanes they use:
 * `2x PCI-E x16 slot1x PCI-E x1 slotPCI_E1 Gen PCIe 5.0 supports up to x16 (From CPU) ...`.
 * The longest slots have the most lanes.
 */
function newSlots(text: string, context: MapContext) {
  const sizes = [...text.matchAll(/(\d)x PCI-E x(\d+) slot/gi)]
    .flatMap(([, count, lanes]) => Array.from({ length: Number(count) }, () => Number(lanes)))
    .sort((a, b) => b - a);
  const slots = [
    ...text.matchAll(
      /PCI_E\d (?:Gen )?PCIe ([\d.]+) supports up to (?:x(\d+) )?\(From (CPU|Chipset)\)/gi
    ),
  ]
    .map(([slot, generation, lanes, from]) => ({
      slot,
      version: Number(generation),
      lanes: lanes ? Number(lanes) : undefined,
      controller: (/cpu/i.test(from) ? "CPU" : "Chipset") as Controller,
    }))
    .sort((a, b) =>
      a.lanes && b.lanes
        ? b.lanes - a.lanes
        : Number(b.controller === "CPU") - Number(a.controller === "CPU")
    );
  if (sizes.length !== slots.length) {
    context.issue("mainboard_pcie", "the counted and the listed slots differ", text);
    return [];
  }

  return slots.flatMap((slot, index) => {
    const size = sizes[index];
    // Two slots with the same lanes and different sizes: nothing tells which one is longer
    const isAmbiguous = slots.some(
      (other, position) =>
        sizes[position] !== size &&
        other.lanes === slot.lanes &&
        (other.lanes !== undefined || other.controller === slot.controller) &&
        (other.version !== slot.version || other.controller !== slot.controller)
    );
    if (isAmbiguous || (slot.lanes && slot.lanes > size)) {
      context.issue("mainboard_pcie", "the size of a slot is not clear", slot.slot);
      return [];
    }
    return [
      {
        controller: slot.controller,
        version: slot.version,
        width: `x${size}` as Width,
        count: 1,
      },
    ];
  });
}

export function pcieSlots(record: RecordReader, context: MapContext) {
  const listed = record.text("Slot");
  const lines = record.lines("Expansion Slot", "Expansion Slots", "Slots");
  const legacy = (listed ?? lines.join("\n")).match(/\d\s*x PCI slot/i);
  if (legacy) context.issue("mainboard_pcie", "a PCI slot has no PCIe version", legacy[0]);
  return listed
    ? newSlots(listed, context)
    : oldSlots(lines, chipset(record.text("Chipset")), context);
}

const sum = (matches: RegExpMatchArray[]) =>
  matches.reduce((total, [, count]) => total + Number(count), 0);

export function storageSlots(record: RecordReader, context: MapContext) {
  const text = [
    record.text("Storage"),
    record.text("SATA Ports"),
    record.text("M.2 SSD Slot", "M.2 SSD Slots", "M.2 & U.2 SSD Slots"),
  ]
    .filter(Boolean)
    .join("\n");
  if (!text) {
    context.issue("mainboard_storage", "the storage is not stated");
    return [];
  }

  // `6x SATA ports`, `SATAA~B (From ASM1061)`, then the ports A and B counted again
  const repeated = /SATA_?A~B[^]*(\d\s*x SATA 6G[^\n]*SATA_?A &)/i.exec(text)?.[1];
  const sata = sum([...text.replace(repeated ?? "", "").matchAll(/(\d)\s*x SATA 6G/gi)]);

  const headers = [...text.matchAll(/(\d)\s*x M\.2([^\n]*)/gi)];
  const keyed = headers.filter(([, , rest]) => /Key M/i.test(rest));
  const counted = sum(keyed.length ? keyed : headers);
  const listed = new Set(
    [...text.matchAll(/M\.2_(\d) (?:Source )?\(From/gi)].map(([, index]) => index)
  ).size;

  return [
    { form_factor: "SATA" as const, count: sata },
    { form_factor: "M.2 PCIe" as const, count: Math.max(counted, listed) },
    { form_factor: "U.2" as const, count: sum([...text.matchAll(/(\d)\s*x U\.2/gi)]) },
  ].filter(({ count }) => count > 0);
}

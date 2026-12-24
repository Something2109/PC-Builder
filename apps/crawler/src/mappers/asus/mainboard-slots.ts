import { InternalConnectors } from "@pc-builder/shared/interface";

import { chipsetPcieVersion, FROM_CHIPSET } from "../core/pcie";
import { MapContext } from "../core/types";
import { Split } from "./split";

type Controller = InternalConnectors.PCIe.Controller;
type Slot = { version: number; width: InternalConnectors.PCIe.Width };
type SlotRow = Slot & { controller: Controller; count: number };

/** The slots under one title, one entry for each slot. */
type Group = { controller: Controller; slots: Slot[] };

const FIELD = "mainboard_pcie";

/** The title that ends the text, before the next slots: `AMD B650 Chipset`, `... Processors*`. */
function title(text: string): Controller | undefined {
  const last = [...text.matchAll(/chipset|processors?|-lane cpu/gi)].pop()?.[0].toLowerCase();
  if (!last) return undefined;
  return last === "chipset" ? "Chipset" : "CPU";
}

function slot(text: string): Slot | undefined {
  const match = text.match(/^PCI(?:e|-E) ?(\d\.\d(?:\/\d\.\d)*) ?x ?(16|8|4|1)(?!\d)/i);
  if (!match) return undefined;
  return {
    version: Math.max(...match[1].split("/").map(Number)),
    width: InternalConnectors.PCIe.Width.parse(`x${match[2]}`),
  };
}

/**
 * The same slots are listed again for each processor family, with fewer slots or an older version
 * for some: keep the most slots of each width, at their highest version.
 */
function merge(groups: Group[], controller: Controller): SlotRow[] {
  const best = new Map<Slot["width"], number[]>();
  for (const { slots } of groups.filter((group) => group.controller === controller)) {
    for (const width of new Set(slots.map((slot) => slot.width))) {
      const versions = slots
        .filter((slot) => slot.width === width)
        .map(({ version }) => version)
        .sort((a, b) => b - a);
      const current = best.get(width) ?? [];
      const length = Math.max(current.length, versions.length);
      best.set(
        width,
        Array.from({ length }, (_, i) => Math.max(current[i] ?? 0, versions[i] ?? 0))
      );
    }
  }
  return [...best].flatMap(([width, versions]) =>
    versions.map((version) => ({ controller, version, width, count: 1 }))
  );
}

/** The slots of the pages that keep the titles of the list in order. */
export function expansionSlots(
  { lead, items }: Split,
  context: MapContext,
  chipset?: string
): SlotRow[] {
  const groups: Group[] = [];
  const hasChipset = [lead, ...items.map(({ text }) => text)].some(
    (text) => title(text) === "Chipset"
  );
  let controller = title(lead);
  // The slots under this title that may belong to either controller
  let unknown: Slot[] = [];
  const start = (next?: Controller) => {
    unknown = [];
    groups.push({ controller: "Unknown", slots: unknown });
    if (next) groups.push({ controller: next, slots: [] });
  };
  start(controller);

  // A few pages start with a summary of the slots, before the first title
  const summary = controller ? 0 : items.findIndex(({ text }) => title(text)) + 1;
  const untitled = summary > 0 && summary < items.length;

  items.forEach(({ count, text }, index) => {
    const value = `${count} x ${text.slice(0, 60)}`;
    let found = slot(text);
    // `3 x PCIe x1`
    const width = found ? undefined : text.match(/^PCIe x(16|4|1)(?!\d)/i)?.[1];
    const version = width && chipsetPcieVersion(chipset, Number(width));
    if (version) {
      found = { version, width: InternalConnectors.PCIe.Width.parse(`x${width}`) };
      context.issue(FIELD, FROM_CHIPSET, value);
    }
    // Without a chipset title, the slots with a single lane are listed with those of the processor
    const doubtful = !hasChipset && /^\S+ \S+ x1\b|x1 mode/i.test(text);

    if (untitled && index < summary) {
      // Listed again below
    } else if (!found) context.issue(FIELD, "no matching slot or version", value);
    else {
      const slots = !controller || doubtful ? unknown : groups[groups.length - 1].slots;
      const each = found;
      slots.push(...Array.from({ length: count }, () => each));
    }

    const next = title(text);
    if (next) {
      controller = next;
      start(controller);
    }
  });
  return InternalConnectors.PCIe.Controller.options.flatMap((name) => merge(groups, name));
}

/** `x16 (x16 or dual x8)` and `x16`, but not `x16 (x4 mode)`: one line of them for each family. */
const FULL_SLOT = /^PCI\S+ \S+ ?x16(?! ?\((?:max at )?x[124] ?mode)/i;

/**
 * The old ROG pages shuffle the titles and the slots: only a lone slot has a known controller. The
 * others are still the slots of the board, unless they are repeated for each processor family.
 */
export function shuffledSlots(split: Split, context: MapContext, chipset?: string): SlotRow[] {
  if (split.items.length <= 1) return expansionSlots(split, context, chipset);
  const value = split.items.map(({ count, text }) => `${count} x ${text}`).join(" | ");
  const isRepeated =
    split.items.filter(({ text }) => FULL_SLOT.test(text)).length > 1 ||
    /x8 mode|x1 \(x16/i.test(value);
  const slots = split.items.flatMap(({ count, text }) => {
    const found = slot(text);
    return found ? [{ ...found, controller: "Unknown" as const, count }] : [];
  });
  if (isRepeated || slots.length < split.items.length) {
    context.issue(FIELD, "the slots of the shuffled list may be repeated", value);
    return [];
  }
  return slots;
}

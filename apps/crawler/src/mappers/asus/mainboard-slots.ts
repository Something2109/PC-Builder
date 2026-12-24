import { InternalConnectors } from "@pc-builder/shared/interface";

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
export function expansionSlots({ lead, items }: Split, context: MapContext): SlotRow[] {
  const groups: Group[] = [];
  const hasChipset = [lead, ...items.map(({ text }) => text)].some(
    (text) => title(text) === "Chipset"
  );
  let controller = title(lead);
  if (controller) groups.push({ controller, slots: [] });

  // A few pages start with a summary of the slots, before the first title
  const summary = controller ? 0 : items.findIndex(({ text }) => title(text)) + 1;
  const untitled = summary > 0 && summary < items.length;

  items.forEach(({ count, text }, index) => {
    const found = slot(text);
    const value = `${count} x ${text.slice(0, 60)}`;
    // Without a chipset title, the slots with a single lane are listed with those of the processor
    const doubtful = !hasChipset && /^\S+ \S+ x1\b|x1 mode/i.test(text);

    if (untitled && index < summary) {
      // Listed again below
    } else if (!found) context.issue(FIELD, "no matching slot or version", value);
    else if (!controller || doubtful) context.issue(FIELD, "controller not told", value);
    else groups[groups.length - 1].slots.push(...Array.from({ length: count }, () => found));

    const next = title(text);
    if (next) {
      controller = next;
      groups.push({ controller, slots: [] });
    }
  });
  return [...merge(groups, "CPU"), ...merge(groups, "Chipset")];
}

/** The old ROG pages shuffle the titles and the slots: only a lone slot can be trusted. */
export function shuffledSlots(split: Split, context: MapContext): SlotRow[] {
  if (split.items.length <= 1) return expansionSlots(split, context);
  const value = split.items.map(({ count, text }) => `${count} x ${text}`).join(" | ");
  context.issue(FIELD, "controller not told: the titles of the list are shuffled", value);
  return [];
}

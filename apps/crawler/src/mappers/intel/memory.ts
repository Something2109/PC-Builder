import { InternalConnectors } from "@pc-builder/shared/interface";

import { MapContext, PartDraft } from "../core/types";
import { gigabytes } from "../core/values";

type MemoryRow = NonNullable<PartDraft["cpu_memory"]>[number];

/** One memory generation of the cell, e.g. `LPDDR5` or `DDR3`. */
type MemoryItem = {
  /** `DDR3` also for DDR3L. Without generation (`DDR 1333`) it is just `DDR` or `LPDDR`. */
  type: string;
  speeds: number[];
  /** `4x32`: channels and their width in bits, when stated for this type. */
  channels?: number;
  width?: number;
  capacity?: number;
};

type Limits = {
  capacity?: number;
  channels?: number;
  bandwidth?: number;
  /** The speed of the whole controller, for cells that name the types only. */
  speed?: number;
};

/** `DDR3/4` and `LPDDR5/x` are two types. */
const TYPE = /(LP-?)?DDR(\d?X?)(?:\/(\d|x)(?![\dx]))?/gi;

/** `1333/1600` and `2400MT/s`, but not `1.35V`, `16GB` or `1DPC`. */
const speeds = (text: string) =>
  [...text.matchAll(/(?<![\d.])\d{3,4}(?![\d.]|\s*GB)/g)].map(([speed]) => Number(speed));

/**
 * Split a `Memory Types` cell into its generations, each one with its own speeds:
 * `Up to DDR5 4800 MT/s Up to DDR4 3200 MT/s`, `DDR4-2400 | LPDDR3-2133`, `DDR3/DDR3L 1333/1600`.
 * Types joined by `/` or `and` share the speeds behind them.
 */
export function memoryItems(text: string): MemoryItem[] {
  const matches = [...text.matchAll(TYPE)];
  const segments = matches.map((match, index) => ({
    names: [match[2], /x/i.test(match[3] ?? "") ? `${match[2]}x` : match[3]]
      .filter((generation, position) => position === 0 || generation)
      .map((generation) => `${match[1] ? "LP" : ""}DDR${generation.toLowerCase()}`),
    before: text.slice(0, match.index),
    after: text.slice(match.index + match[0].length, matches[index + 1]?.index),
  }));

  return segments.flatMap(({ names, before, after }, index) => {
    let shared = after;
    for (let next = index; /^(?:[LX]|-?RS|\/|\s)*(?:\/|\sand\s*)$/i.test(shared);) {
      const following = segments[++next];
      if (!following) break;
      shared = following.after;
    }

    const layout = before.match(/(\d)x(16|32|64)\s*$/);
    const limit = after.match(/\bMax\b.*/i)?.[0];
    const top = after.match(/Max Speed (\d+)/i);
    return names.map((type) => ({
      type,
      speeds: top ? [Number(top[1])] : speeds(shared),
      channels: layout ? Number(layout[1]) : undefined,
      width: layout ? Number(layout[2]) : undefined,
      capacity: limit ? Math.max(0, ...gigabytes(limit)) || undefined : undefined,
    }));
  });
}

/**
 * `DDR 1333` and `LPDDR 1333/1600` are of the third generation: the second one ends at 1066 MT/s
 * and the fourth one is faster. The other processors of these families state it.
 */
const isThird = ({ type, speeds }: MemoryItem) =>
  !/\d/.test(type) && speeds.length > 0 && speeds.every((speed) => speed >= 1333 && speed <= 1600);

const generation = (type: string) =>
  Number(type.match(/\d/)?.[0] ?? 0) - (/^LP/.test(type) ? 0.5 : 0);

/**
 * One row for each generation. The limits of the source are single values for the processor:
 * the channels hold for every type; the size and the lone speed belong to the newest type; the
 * bandwidth to the types it can be computed from.
 */
export function memoryRows(text: string | undefined, limits: Limits, context: MapContext) {
  const items = memoryItems(text ?? "").map((item) => {
    if (!isThird(item)) return item;
    context.issue("cpu_memory.type", "generation not stated: the one of the speed", text);
    return { ...item, type: `${item.type}3` };
  });
  if (items.length === 0) {
    const known = Object.entries(limits).filter(([, value]) => value !== undefined);
    if (text || known.length > 0) {
      const value = text ?? known.map(([key, limit]) => `${key} ${limit}`).join(", ");
      context.issue("cpu_memory.type", "memory without type", value);
    }
    return [];
  }

  const newest = [...items].sort((a, b) => generation(b.type) - generation(a.type))[0].type;
  const rows = new Map<string, MemoryRow & { bits?: number }>();

  for (const item of items) {
    const row = rows.get(item.type) ?? {};
    // The clock of the only type listed; a lone speed says nothing about the older ones
    const lone = item.type === newest ? limits.speed : undefined;
    const speed = Math.max(row.speed ?? 0, ...item.speeds) || lone;
    const channels = item.channels ?? row.channel_count ?? limits.channels;
    rows.set(item.type, {
      speed,
      channel_count: channels,
      capacity: item.capacity ?? row.capacity,
      bits: item.width ? item.width * (item.channels ?? 1) : (row.bits ?? (channels ?? 0) * 64),
    });
  }

  const target = rows.get(newest);
  if (target) target.capacity ??= limits.capacity;

  if (limits.bandwidth) {
    const matches = [...rows.values()].filter(({ speed, bits }) => {
      const computed = ((speed ?? 0) * (bits ?? 0)) / 8000;
      return Math.abs(computed / (limits.bandwidth ?? 1) - 1) < 0.03;
    });
    if (rows.size === 1 && target) target.bandwidth = limits.bandwidth;
    else if (matches.length > 0) matches.forEach((row) => (row.bandwidth = limits.bandwidth));
    else {
      context.issue(
        "cpu_memory.bandwidth",
        "unknown memory type of the bandwidth",
        limits.bandwidth
      );
    }
  }

  return [...rows].flatMap(([name, { bits: _bits, ...row }]): MemoryRow[] => {
    const type = InternalConnectors.RAM.options.find((option) => option === name.toUpperCase());
    if (type) return [{ type, ...row }];
    const detail = Object.entries(row)
      .filter(([, value]) => value !== undefined)
      .map(([key, value]) => `${key} ${value}`);
    context.issue(
      "cpu_memory.type",
      /\d/.test(name) ? `no value for ${name}` : "memory type without generation",
      [name, ...detail].join(", ")
    );
    return [];
  });
}

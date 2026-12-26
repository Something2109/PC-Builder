import { InternalConnectors } from "@pc-builder/shared/interface";
import Part, { Information, Infos, Mapping, Products } from "@pc-builder/shared/part";
import { z } from "zod";

import { inspectFieldSchema } from "@/features/part/components/utils/schemaInspector";
import { formatLaunchDate } from "@/utils/date";

/**
 * What a part has for a spec.
 * - `absent`: its list (ports, sockets...) is known, and does not have this one.
 * - `missing`: nobody wrote it down, so it says nothing about the part.
 */
export type Cell = { state: "known" | "absent" | "missing"; text: string };

/** `unknown`: the known values are the same, but not every part has one. */
export type RowStatus = "same" | "different" | "unknown";

export type ComparisonRow = { label: string; cells: Cell[]; status: RowStatus };

export type ComparisonGroup = { title: string; rows: ComparisonRow[] };

type Item = Record<string, unknown>;

const MISSING: Cell = { state: "missing", text: "No data" };
const ABSENT: Cell = { state: "absent", text: "Not listed" };

const toCell = (text?: string): Cell => (text ? { state: "known", text } : MISSING);

/** The part page shows this speed in MT/s, whatever the schema says. */
const UNITS: Partial<Record<Infos, Record<string, string>>> = {
  [Infos.CPU_MEMORY]: { speed: "MT/s" },
};

function formatValue(schema: z.ZodTypeAny, value: unknown, unit?: string): string | undefined {
  if (value === undefined || value === null || value === "") return undefined;

  const { type, unitConfig, suffixConfig } = inspectFieldSchema(schema);
  if (type === "boolean") return value ? "Yes" : "No";
  if (type !== "number") return String(value);

  const suffix = unit ?? unitConfig?.target ?? suffixConfig?.suffix;
  return suffix ? `${Number(value)}\u00a0${suffix}` : String(Number(value));
}

function toRow(label: string, cells: Cell[]): ComparisonRow {
  const told = cells.filter(({ state }) => state !== "missing");

  let status: RowStatus = told.length < cells.length ? "unknown" : "same";
  if (new Set(told.map(({ text }) => text)).size > 1) status = "different";

  return { label, cells, status };
}

/** Rows nobody has a value for say nothing. */
const hasValue = ({ cells }: ComparisonRow) => cells.some(({ state }) => state === "known");

function getSchema(info: Infos) {
  const { Info, Model } = Information.Schemas[info];
  return {
    shape: Info.shape as Record<string, z.ZodTypeAny>,
    model: Model.shape as Record<string, z.ZodTypeAny>,
    labels: Information.Labels[info] as Record<string, string>,
  };
}

/** The specs a part has once, as its socket. */
function toSpecRows(info: Infos, parts: Part.Model[]): ComparisonRow[] {
  const { shape, labels } = getSchema(info);

  return Object.entries(shape).map(([key, schema]) =>
    toRow(
      labels[key] ?? key,
      parts.map((part) => toCell(formatValue(schema, (part[info] as Item | null)?.[key])))
    )
  );
}

/** The specs a part has several times, as its ports: one row for each of them. */
function toListRows(info: Infos, parts: Part.Model[]): ComparisonRow[] {
  const { shape, model, labels } = getSchema(info);
  const lists = parts.map((part) => (part[info] ?? []) as Item[]);

  // What tells two items of a list apart is never null.
  const keys = Object.keys(shape).filter((key) => !(model[key] instanceof z.ZodNullable));
  const details = Object.keys(shape).filter((key) => !keys.includes(key));
  // Without details, the last key is the value: the radiators of each side of a case.
  const values = details.length > 0 ? details : keys.slice(-1);
  const named = keys.filter((key) => !values.includes(key));

  const format = (key: string, item: Item) =>
    formatValue(shape[key], item[key], UNITS[info]?.[key]);

  const toName = (item: Item) => {
    if (info === Infos.MAIN_PCIE) {
      const { controller, version, width } = item as Part.Model[Infos.MAIN_PCIE][number];
      return `${controller} · ${InternalConnectors.PCIe.toString(version, width)}`;
    }
    return named.map((key) => format(key, item)).join(" · ");
  };

  /** One cell for each part, for the items with a name. */
  const toCells = (name: string, read: (item: Item) => string | undefined) =>
    lists.map((list) => {
      // An empty list is one nobody filled in.
      if (list.length === 0) return MISSING;

      const items = list.filter((item) => toName(item) === name);
      if (items.length === 0) return ABSENT;

      const texts = items.map(read).filter((text) => text !== undefined);
      return toCell([...new Set(texts)].sort().join(", "));
    });

  const names = [...new Set(lists.flat().map(toName))];

  return names.flatMap((name) => {
    const rows = values
      .map((key) => {
        const label = labels[key] ?? key;
        const title = details.length > 0 ? `${name} · ${label}` : name || label;
        return toRow(
          title,
          toCells(name, (item) => format(key, item))
        );
      })
      .filter(hasValue);

    // Without any detail, that a part has it is still worth a row.
    return rows.length > 0
      ? rows
      : [
          toRow(
            name,
            toCells(name, () => "Listed")
          ),
        ];
  });
}

/** The specs of parts of one kind side by side, grouped as on the page of a part. */
export function compareParts(product: Products, parts: Part.Model[]): ComparisonGroup[] {
  const general: ComparisonGroup = {
    title: "General",
    rows: [
      toRow(
        Part.Label.brand,
        parts.map(({ brand }) => toCell(brand ?? undefined))
      ),
      toRow(
        Part.Label.series,
        parts.map(({ series }) => toCell(series ?? undefined))
      ),
      toRow(
        Part.Label.code_name,
        parts.map(({ code_name }) => toCell(code_name))
      ),
      toRow(
        Part.Label.launch_date,
        parts.map(({ launch_date: date }) => toCell(date ? formatLaunchDate(date) : undefined))
      ),
    ],
  };

  const specs = Mapping.Info[product].map((info: Infos) => ({
    title: Information.Label[info],
    rows:
      Information.DTO[info] instanceof z.ZodArray
        ? toListRows(info, parts)
        : toSpecRows(info, parts),
  }));

  return [general, ...specs]
    .map(({ title, rows }) => ({ title, rows: rows.filter(hasValue) }))
    .filter(({ rows }) => rows.length > 0);
}

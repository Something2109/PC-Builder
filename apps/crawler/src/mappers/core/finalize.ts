import Part, { Information, Infos, standardName } from "@pc-builder/shared/part";
import { z } from "zod";

import { isPortName } from "./names";
import { MapIssue, PartDraft } from "./types";

type Row = Record<string, unknown>;

const TEXT_COLUMNS = new Set(["name", "code_name", "series"]);

/** Names are compared and searched, so the marks and the invisible characters of some pages are left out. */
const plainText = (text: string) =>
  text
    .replace(/[®™©]|\((?:R|TM)\)/g, "")
    .replace(/[\u00AD\u200B-\u200F\u2060\uFEFF]/g, "")
    .replace(/\s+/g, " ")
    .trim();

/**
 * The columns that, with the part id, are the primary key of the one-to-many tables
 * (see `apps/backend/models/parts/info`). Two rows with the same key cannot be saved.
 */
export const ROW_KEYS: { [key in Infos]?: readonly string[] } = {
  [Infos.CPU_CORES]: ["name"],
  [Infos.CPU_MEMORY]: ["type"],
  [Infos.GRAPHIC_CARD_PORT]: ["type", "name"],
  [Infos.MAIN_POWER]: ["type"],
  [Infos.MAIN_PCIE]: ["controller", "version", "width"],
  [Infos.MAIN_STORAGE]: ["form_factor"],
  [Infos.MAIN_USB]: ["generation", "connector"],
  [Infos.MAIN_FAN]: ["type", "connector"],
  [Infos.PSU_CONNECTOR]: ["type"],
  [Infos.CASE_FAN]: ["case_side", "form_factor"],
  [Infos.CASE_MAIN]: ["form_factor"],
  [Infos.CASE_HARD_DRIVE]: ["place", "form_factor"],
  [Infos.CASE_RADIATOR]: ["case_side", "form_factor"],
  [Infos.CASE_PSU]: ["psu_support"],
  [Infos.CPU_BLOCK_SOCKET]: ["socket"],
  [Infos.EXTERNAL_PORTS]: ["type", "name"],
};

const PORT_TABLES = {
  [Infos.EXTERNAL_PORTS]: "external_ports",
  [Infos.GRAPHIC_CARD_PORT]: "graphic_card_port",
} as const;

/** With a real host: `https:/png/300` is an address for the URL parser. */
const ADDRESS = /^https?:\/\/[^/\s]+\.[^/\s]+\/\S*$/i;

const MAX_STRING = 255;
/** `count` columns are TINYINT, but SMALLINT for the cores. */
const maxCount = (info: string) => (info === Infos.CPU_CORES ? 32767 : 127);

const isEmpty = (value: unknown) =>
  value === undefined || value === null || value === "" || Number.isNaN(value);

/** Keep the attributes of a row that fit their column, report the others. */
function validateRow(info: string, row: Row, shape: z.ZodRawShape, issues: MapIssue[]): Row {
  const result: Row = {};

  for (const [key, value] of Object.entries(row)) {
    if (isEmpty(value)) continue;

    const field = `${info}.${key}`;
    const schema = shape[key] as z.ZodType | undefined;
    if (!schema) {
      issues.push({ field, reason: "unknown attribute", value: String(value) });
      continue;
    }

    const parsed = schema.safeParse(value);
    const tooLarge =
      (typeof value === "string" && value.length > MAX_STRING) ||
      (key === "count" && Number(value) > maxCount(info));
    if (!parsed.success || tooLarge) {
      issues.push({ field, reason: "invalid value", value: String(value) });
      continue;
    }

    result[key] = parsed.data;
  }

  return result;
}

/** Merge the rows sharing a primary key: counts add up, other numbers keep the highest. */
export function mergeRows(rows: Row[], keys: readonly string[]): Row[] {
  const merged = new Map<string, Row>();

  for (const row of rows) {
    const hash = JSON.stringify(keys.map((key) => row[key]));
    const existing = merged.get(hash);
    if (!existing) {
      merged.set(hash, { ...row });
      continue;
    }

    for (const [key, value] of Object.entries(row)) {
      if (keys.includes(key)) continue;
      const current = existing[key];
      if (typeof value !== "number" || typeof current !== "number") existing[key] ??= value;
      else existing[key] = key === "count" ? current + value : Math.max(current, value);
    }
  }

  return [...merged.values()];
}

/**
 * Turn the draft of a mapper into a part the database accepts: invalid attributes are dropped
 * and reported, rows are merged by primary key, and empty information is left out.
 * @returns A null part when its name or code name is missing.
 */
export function finalize(draft: PartDraft): { part: Part.DTO | null; issues: MapIssue[] } {
  const issues: MapIssue[] = [];
  const infos = new Set<string>(Object.values(Infos));
  const shape = Part.DTO.shape as unknown as Record<string, z.ZodType>;
  const basic: Row = {};
  const result: Row = {};

  const brand = typeof draft.brand === "string" ? plainText(draft.brand) : undefined;
  const code = typeof draft.code_name === "string" ? plainText(draft.code_name) : undefined;

  for (const [key, value] of Object.entries(draft)) {
    if (isEmpty(value)) continue;
    if ((key === "url" || key === "image_url") && !ADDRESS.test(String(value))) {
      issues.push({ field: `part.${key}`, reason: "invalid address", value: String(value) });
      continue;
    }
    if (!infos.has(key)) {
      if (typeof value !== "string") basic[key] = value;
      else if (key === "name")
        basic[key] = standardName(plainText(value), brand, code, draft.part ?? undefined);
      else basic[key] = TEXT_COLUMNS.has(key) ? plainText(value) : value.trim();
      continue;
    }

    const schema = Information.DTO[key as Infos] as unknown;
    if (!(schema instanceof z.ZodArray)) {
      const { shape: columns } = (schema as z.ZodOptional<z.ZodNullable<z.ZodObject>>)
        .unwrap()
        .unwrap();
      const row = validateRow(key, value as Row, columns, issues);
      if (Object.keys(row).length > 0) result[key] = row;
      continue;
    }

    const { shape: columns } = schema.element as z.ZodObject;
    const keys = ROW_KEYS[key as Infos] ?? [];
    const rows = (value as Row[])
      .map((row) => validateRow(key, row, columns, issues))
      .filter((row) => {
        const missing = keys.filter((name) => row[name] === undefined);
        if (missing.length > 0 && Object.keys(row).length > 0) {
          issues.push({
            field: key,
            reason: `row without ${missing.join(", ")}`,
            value: JSON.stringify(row),
          });
        }
        if (missing.length > 0) return false;

        const isPort = key === Infos.EXTERNAL_PORTS || key === Infos.GRAPHIC_CARD_PORT;
        if (!isPort || isPortName(PORT_TABLES[key], String(row.type), String(row.name)))
          return true;
        issues.push({
          field: `${key}.name`,
          reason: `not a final name of ${row.type}`,
          value: String(row.name),
        });
        return false;
      });
    if (rows.length > 0) result[key] = mergeRows(rows, keys);
  }

  const partShape = Object.fromEntries(Object.entries(shape).filter(([key]) => !infos.has(key)));
  const part = { ...validateRow("part", basic, partShape, issues), ...result };

  const parsed = Part.DTO.safeParse(part);
  if (!parsed.success) {
    for (const { path, message } of parsed.error.issues) {
      issues.push({ field: path.join("."), reason: message });
    }
    return { part: null, issues };
  }
  return { part: parsed.data, issues };
}

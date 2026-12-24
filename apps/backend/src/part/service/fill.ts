import Part, { Infos } from "@pc-builder/shared/part";
import { Model, Transaction } from "sequelize";

import { PartInformation } from "@/models/parts";

const BASIC = ["brand", "series", "launch_date", "url", "image_url"] as const;

const isEmpty = (value: unknown) => value === undefined || value === null || value === "";

/** Numbers lose digits in the FLOAT and the integer columns: 4.5 can be stored as 4. */
const isSame = (stored: unknown, given: unknown) => {
  if (stored instanceof Date) return stored.getTime() === new Date(given as string).getTime();
  if (typeof stored === "number" && typeof given === "number") {
    return Math.abs(stored - given) < (Number.isInteger(stored) ? 1 : 0.01);
  }
  return JSON.stringify(stored).toLowerCase() === JSON.stringify(given).toLowerCase();
};

export type FillResult = {
  /** The columns, and the tables without any row before, that got a value. */
  filled: string[];
  /** The stored values that are not the given ones. They are kept. */
  kept: { field: string; stored: unknown; given: unknown }[];
};

/** Set the empty columns of an instance. */
function fillRow(
  instance: Model,
  given: Record<string, unknown>,
  keys: readonly string[],
  prefix: string,
  result: FillResult
) {
  const row = instance as unknown as Record<string, unknown>;
  for (const key of keys) {
    if (isEmpty(given[key])) continue;
    if (isEmpty(row[key])) {
      row[key] = given[key];
      result.filled.push(prefix + key);
    } else if (!isSame(row[key], given[key])) {
      result.kept.push({ field: prefix + key, stored: row[key], given: given[key] });
    }
  }
}

/**
 * Add what a stored part misses, without changing any value it has. A table with several rows for
 * a part (slots, ports...) is only filled when it has none: rows of two sources would add up.
 * @param save Without it, only tell what would be filled.
 */
export async function fillPart(
  id: string,
  part: Part.DTO,
  infos: readonly Infos[],
  save: boolean,
  transaction?: Transaction
): Promise<FillResult> {
  const result: FillResult = { filled: [], kept: [] };
  const instance = await PartInformation.findByPk(id, {
    include: ["brandRelation", "seriesRelation"],
    transaction,
  });
  if (!instance) throw new Error(`No part with the id ${id}`);

  fillRow(instance, part as Record<string, unknown>, BASIC, "", result);
  if (save && result.filled.length > 0) await instance.save({ transaction });

  for (const info of infos) {
    const given = part[info];
    if (isEmpty(given)) continue;

    const { target, isMultiAssociation } = PartInformation.associations[info];
    const rows = (Array.isArray(given) ? given : [given]) as Record<string, unknown>[];
    const stored = await target.unscoped().findAll({ where: { id }, transaction });

    if (stored.length === 0) {
      if (rows.length > 0) result.filled.push(info);
      if (save) for (const row of rows) await target.build({ id, ...row }).save({ transaction });
      continue;
    }
    if (isMultiAssociation) continue;

    const before = result.filled.length;
    fillRow(stored[0], rows[0], Object.keys(rows[0]), `${info}.`, result);
    if (save && result.filled.length > before) await stored[0].save({ transaction });
  }

  return result;
}

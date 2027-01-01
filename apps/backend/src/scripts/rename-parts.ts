/**
 * Rename every stored part to `standardName(name, brand)`.
 *
 * Usage: rename-parts [--apply]
 *   --apply  Save the new names and regenerated slugs. Without it, only tell what would happen.
 */
import { generateSlug, standardName } from "@pc-builder/shared/part";
import { parseArgs } from "node:util";
import { QueryTypes, Transaction } from "sequelize";

import { Connection } from "@/models/Connection";
import { PartInformation } from "@/models/parts";

import "reflect-metadata";

const EXAMPLES_PER_BRAND = 5;

export type StoredPart = {
  id: string;
  part: string;
  name: string;
  brand: string | null;
  slug?: string;
  code_name?: string | null;
};

export type PlannedRename = StoredPart & {
  nextName: string;
};

export type BrandRenameSummary = {
  brand: string;
  count: number;
  examples: PlannedRename[];
};

export type NameCollision = {
  part: string;
  nextName: string;
  parts: { id: string; name: string; brand: string | null }[];
};

export type RenamePlan = {
  changes: PlannedRename[];
  byBrand: BrandRenameSummary[];
  collisions: NameCollision[];
};

/** Whether the slug was made from another name: a number or the code name may follow it. */
export const isStaleSlug = (name: string, slug: string) =>
  !slug.startsWith(generateSlug(name).slice(0, 60));

/** Compute the parts to rename, per-brand summaries, and any new same-type name collisions. */
export function planRenames(parts: readonly StoredPart[]): RenamePlan {
  const changes: PlannedRename[] = [];
  const brands = new Map<string, BrandRenameSummary>();
  const byTypeAndName = new Map<string, { part: string; nextName: string; items: StoredPart[] }>();

  for (const item of parts) {
    const nextName = standardName(item.name, item.brand, item.code_name, item.part);
    if (!nextName) continue;

    const key = `${item.part}\0${nextName}`;
    let group = byTypeAndName.get(key);
    if (!group) {
      group = { part: item.part, nextName, items: [] };
      byTypeAndName.set(key, group);
    }
    group.items.push(item);

    if (nextName === item.name) continue;

    const rename: PlannedRename = { ...item, nextName };
    changes.push(rename);

    const brand = item.brand || "(no brand)";
    let summary = brands.get(brand);
    if (!summary) {
      summary = { brand, count: 0, examples: [] };
      brands.set(brand, summary);
    }
    summary.count++;
    if (summary.examples.length < EXAMPLES_PER_BRAND) summary.examples.push(rename);
  }

  const byBrand = [...brands.values()].sort((a, b) => a.brand.localeCompare(b.brand));
  const collisions: NameCollision[] = [...byTypeAndName.values()]
    .filter(({ items }) => new Set(items.map(({ name }) => name)).size > 1)
    .map(({ part, nextName, items }) => ({
      part,
      nextName,
      parts: items.map(({ id, name, brand }) => ({ id, name, brand })),
    }))
    .sort((a, b) => a.part.localeCompare(b.part) || a.nextName.localeCompare(b.nextName));

  return { changes, byBrand, collisions };
}

const storedParts = () =>
  Connection.query<StoredPart>(
    "SELECT p.id, p.part, p.name, p.slug, p.code_name, b.name AS brand " +
      "FROM part_information p LEFT JOIN brands b ON b.id = p.brand_id " +
      "ORDER BY b.name, p.part, p.name, p.id",
    { type: QueryTypes.SELECT }
  );

async function renamePart(id: string, nextName: string, transaction: Transaction) {
  const instance = await PartInformation.findByPk(id, {
    include: ["brandRelation", "seriesRelation"],
    transaction,
  });
  if (!instance) throw new Error(`No part with the id ${id}`);
  if (!nextName) return false;

  if (instance.name !== nextName) instance.name = nextName;
  else if (isStaleSlug(nextName, instance.slug)) instance.changed("name", true);
  else return false;

  // Only these two columns are written.
  await instance.save({ fields: ["name", "slug"], transaction });
  return true;
}

async function main() {
  Connection.options.logging = false;
  const { values } = parseArgs({ options: { apply: { type: "boolean", default: false } } });

  const all = await storedParts();
  const plan = planRenames(all);
  console.info(`${all.length} parts in the database, ${plan.changes.length} to rename`);

  for (const { brand, count, examples } of plan.byBrand) {
    console.info(`\n${brand}: ${count}`);
    if (!values.apply) {
      for (const item of examples) {
        console.info(`  "${item.name}" -> "${item.nextName}"`);
      }
    }
  }

  if (plan.collisions.length === 0) {
    console.info("\nNo name collisions.");
  } else {
    console.info(
      `\n${plan.collisions.length} collision group(s) (same product type and new name):`
    );
    for (const collision of plan.collisions) {
      console.info(`  [${collision.part}] "${collision.nextName}" (${collision.parts.length}):`);
      for (const item of collision.parts) {
        console.info(`    - ${item.id} (${item.brand ?? "no brand"}): "${item.name}"`);
      }
    }
  }

  const stale = all.filter(
    (item) =>
      standardName(item.name, item.brand, item.code_name, item.part) === item.name &&
      isStaleSlug(item.name, item.slug ?? "")
  );
  console.info(`\n${stale.length} other parts have a slug of an older name`);

  if (!values.apply) {
    console.info("\nNothing was saved. Use --apply to rename the parts.");
    return;
  }

  let renamed = 0;
  let failed = 0;
  const targets = [...plan.changes, ...stale.map((item) => ({ ...item, nextName: item.name }))];
  for (const [index, item] of targets.entries()) {
    try {
      const updated = await Connection.transaction((transaction) =>
        renamePart(item.id, item.nextName, transaction)
      );
      if (updated) renamed++;
    } catch (error) {
      failed++;
      console.error(`Failed: ${item.id} "${item.name}" -> "${item.nextName}": ${error}`);
    }
    if ((index + 1) % 500 === 0) console.info(`${index + 1}/${targets.length}`);
  }

  console.info(`\nSaved ${renamed} parts, ${failed} failed.`);
  if (failed > 0) process.exitCode = 1;
}

if (require.main === module) {
  main()
    .catch((error) => {
      console.error(error);
      process.exitCode = 1;
    })
    .finally(() => Connection.close());
}

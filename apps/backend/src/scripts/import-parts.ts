/**
 * Save the parts mapped by `map-data --out <dir>` of the crawler in the database.
 * The parts the database already has are never changed nor added again.
 *
 * With --fill, they only get the information they miss.
 *
 * Usage: import-parts --dir <dir> [--apply] [--fill [--overwrite table.column]] [--brand name] [--product name] [--report file]
 *   --dir      The folder with <brand>/<product>.json.
 *   --apply    Save the parts. Without it, only tell what would happen.
 *   --fill     Add the empty information of the parts the database already has.
 *   --overwrite  With --fill, also replace the different values of this column, e.g.
 *              cpu_spec.socket, or all the rows of a table with several for a part, e.g.
 *              cpu_memory, or `series`. Can be given several times.
 *   --brand    Only this folder, e.g. msi.
 *   --product  Only this product, e.g. mainboard.
 *   --report   Write the skipped and the failed parts to this JSON file.
 */
import Part, { Mapping, Products } from "@pc-builder/shared/part";
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { QueryTypes } from "sequelize";

import { Connection } from "@/models/Connection";
import { PartInformation } from "@/models/parts";

import { CdnService } from "../cdn/cdn.service";
import { DuplicateFinder, Identity } from "../part/service/duplicates";
import { fillPart } from "../part/service/fill";
import { SequelizeCRUDService } from "../part/service/SequelizeCRUD.service";

import "reflect-metadata";

type Stored = Identity & { id: string };
type Imported = Part.DTO & Identity;

async function readParts(dir: string) {
  const parts: { folder: string; part: Imported }[] = [];
  const folders = await readdir(dir, { withFileTypes: true });
  for (const folder of folders.filter((entry) => entry.isDirectory())) {
    for (const file of await readdir(path.join(dir, folder.name))) {
      const product = path.basename(file, ".json");
      if (!Object.values<string>(Products).includes(product)) continue;
      const list = JSON.parse(await readFile(path.join(dir, folder.name, file), "utf8"));
      parts.push(...list.map((part: Imported) => ({ folder: folder.name, part })));
    }
  }
  return parts;
}

const storedParts = () =>
  Connection.query<Stored>(
    "SELECT p.id, p.part, p.name, p.code_name, p.url, b.name AS brand " +
      "FROM part_information p LEFT JOIN brands b ON b.id = p.brand_id",
    { type: QueryTypes.SELECT }
  );

async function main() {
  Connection.options.logging = false;
  const { values } = parseArgs({
    options: {
      dir: { type: "string" },
      apply: { type: "boolean", default: false },
      fill: { type: "boolean", default: false },
      overwrite: { type: "string", multiple: true, default: [] },
      brand: { type: "string" },
      product: { type: "string" },
      report: { type: "string" },
    },
  });
  if (!values.dir) throw new Error("--dir is required: the output folder of map-data");

  const overwrite = values.overwrite ?? [];
  if (overwrite.length > 0 && !values.fill) throw new Error("--overwrite needs --fill");
  const columns = [
    // Not a table of its own, and the product line of a part changes with the mappers
    "series",
    ...Object.values(PartInformation.associations).flatMap(({ as, target, isMultiAssociation }) =>
      isMultiAssociation
        ? [as]
        : Object.keys(target.getAttributes()).map((column) => `${as}.${column}`)
    ),
  ];
  const unknown = overwrite.filter((field) => !columns.includes(field) || field.endsWith(".id"));
  if (unknown.length > 0) throw new Error(`Unknown column: ${unknown.join(", ")}`);

  const all = await readParts(values.dir);
  const chosen = all.filter(
    ({ folder, part }) =>
      (!values.brand || folder === values.brand) &&
      (!values.product || part.part === values.product)
  );
  if (chosen.length === 0) throw new Error(`No parts found in ${values.dir}`);

  // Every part of the folder counts, not only the chosen ones
  const finder = new DuplicateFinder<Stored>(all.map(({ part }) => part));
  const before = await storedParts();
  before.forEach((stored) => finder.add(stored));
  console.info(`${before.length} parts in the database, ${chosen.length} parts to import`);

  // The images keep the address of the manufacturer
  const cdn = { downloadAndOptimize: async () => null } as unknown as CdnService;
  const service = new SequelizeCRUDService(Connection, cdn);

  const counts: Record<
    string,
    { added: number; skipped: number; filled: number; replaced: number; failed: number }
  > = {};
  const skipped: object[] = [];
  const filled: object[] = [];
  const notFilled: object[] = [];

  // A stored part found for two new ones fits neither for sure
  const matches = new Map<string, number>();
  for (const { part } of values.fill ? all : []) {
    const { of, isOther } = finder.find(part) ?? {};
    const id = isOther ? undefined : of?.id;
    if (id) matches.set(id, (matches.get(id) ?? 0) + 1);
  }
  const failed: object[] = [];

  for (const [index, { folder, part }] of chosen.entries()) {
    const count = (counts[folder] ??= { added: 0, skipped: 0, filled: 0, replaced: 0, failed: 0 });
    const { name, code_name, brand, url } = part;

    const duplicate = finder.find(part);
    if (duplicate) {
      count.skipped++;
      const { of, reason } = duplicate;
      skipped.push({ name, code_name, reason, stored: of });
      if (!values.fill && reason !== "code name") {
        console.info(`Skipped by its ${reason}: ${name} [${code_name}] is ${of.name} (${of.id})`);
      }
      if (!values.fill) continue;

      const problem =
        duplicate.isOther || of.part !== part.part
          ? "other product"
          : (matches.get(of.id) ?? 0) > 1
            ? "stored part of several"
            : undefined;
      if (problem) {
        notFilled.push({ name, code_name, product: part.part, problem, stored: of });
        continue;
      }

      try {
        const result = await Connection.transaction((transaction) =>
          fillPart(
            of.id,
            part,
            Mapping.Info[part.part as Products],
            Boolean(values.apply),
            transaction,
            overwrite
          )
        );
        if (result.filled.length > 0) count.filled++;
        if (result.replaced.length > 0) count.replaced++;
        if (result.filled.length + result.kept.length + result.replaced.length > 0) {
          filled.push({ id: of.id, name: of.name, code_name, ...result });
        }
      } catch (error) {
        count.failed++;
        failed.push({ name, code_name, error: String(error) });
        console.error(`Not filled: ${name} [${code_name}]: ${error}`);
      }
      continue;
    }

    try {
      const id = values.apply
        ? (await service.create(part, [...Mapping.Info[part.part as Products]])).id
        : `new-${index}`;
      finder.add({ id: String(id), part: part.part as string, name, code_name, brand, url });
      count.added++;
    } catch (error) {
      count.failed++;
      failed.push({ name, code_name, error: String(error) });
      console.error(`Failed: ${name} [${code_name}]: ${error}`);
    }
    if (values.apply && (index + 1) % 1000 === 0) console.info(`${index + 1}/${chosen.length}`);
  }

  console.table(counts);
  for (const item of notFilled) console.info("Not filled:", JSON.stringify(item));
  if (values.report) {
    const report = { skipped, filled, notFilled, failed };
    await writeFile(values.report, JSON.stringify(report, null, 2));
  }
  if (!values.apply) console.info("Nothing was saved. Use --apply to save the parts.");
  if (failed.length > 0) process.exitCode = 1;
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => Connection.close());

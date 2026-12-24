import Part, { Mapping, Products } from "@pc-builder/shared/part";
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { QueryTypes } from "sequelize";

import { Connection } from "@/models/Connection";

import { CdnService } from "../cdn/cdn.service";
import { DuplicateFinder, Identity } from "../part/service/duplicates";
import { SequelizeCRUDService } from "../part/service/SequelizeCRUD.service";

/**
 * Save the parts mapped by `map-data --out <dir>` of the crawler in the database.
 * The parts the database already has are never changed nor added again.
 *
 * Usage: import-parts --dir <dir> [--apply] [--brand name] [--product name] [--report file]
 *   --dir      The folder with <brand>/<product>.json.
 *   --apply    Save the parts. Without it, only tell what would happen.
 *   --brand    Only this folder, e.g. msi.
 *   --product  Only this product, e.g. mainboard.
 *   --report   Write the skipped and the failed parts to this JSON file.
 */
import "reflect-metadata";
import "dotenv/config";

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
      brand: { type: "string" },
      product: { type: "string" },
      report: { type: "string" },
    },
  });
  if (!values.dir) throw new Error("--dir is required: the output folder of map-data");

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

  const counts: Record<string, { added: number; skipped: number; failed: number }> = {};
  const skipped: object[] = [];
  const failed: object[] = [];

  for (const [index, { folder, part }] of chosen.entries()) {
    const count = (counts[folder] ??= { added: 0, skipped: 0, failed: 0 });
    const { name, code_name, brand, url } = part;

    const duplicate = finder.find(part);
    if (duplicate) {
      count.skipped++;
      const { of, reason } = duplicate;
      skipped.push({ name, code_name, reason, stored: of });
      if (reason !== "code name") {
        console.info(`Skipped by its ${reason}: ${name} [${code_name}] is ${of.name} (${of.id})`);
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
  if (values.report) await writeFile(values.report, JSON.stringify({ skipped, failed }, null, 2));
  if (!values.apply) console.info("Nothing was saved. Use --apply to save the parts.");
  if (failed.length > 0) process.exitCode = 1;
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => Connection.close());

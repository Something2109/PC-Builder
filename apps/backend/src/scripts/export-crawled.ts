/**
 * Write the parts the crawler server found, kept in the database, to the files `map-data --data <dir>`
 * of the crawler reads. The database is not changed.
 *
 * Usage: export-crawled --out <dir> [--scraper name]
 *   --out      The folder, which gets parts/<brand>/<product>.json.
 *   --scraper  Only the parts of this scraper, e.g. intel.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";

import { Connection } from "@/models/Connection";
import RawPartModel from "@/models/crawler/RawPart.entity";

import { groupRawParts, newestCrawlFirst } from "../crawler/raw-parts";

async function main() {
  const { values } = parseArgs({
    options: { out: { type: "string" }, scraper: { type: "string" } },
  });
  if (!values.out) throw new Error("--out is required: the folder to write the files to");

  Connection.options.logging = false;
  const stored = await RawPartModel.findAll({
    where: values.scraper ? { scraper: values.scraper } : {},
    order: ["id"],
    raw: true,
  });
  if (stored.length === 0) throw new Error("No crawled parts are kept");

  for (const [file, records] of groupRawParts(newestCrawlFirst(stored))) {
    const target = path.join(values.out, file);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, JSON.stringify(records, null, 2));
    console.info(`${target}: ${records.length} records`);
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => Connection.close());

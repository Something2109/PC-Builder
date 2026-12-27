import mongoose from "mongoose";
/**
 * Write the parts the crawler server found, kept in MongoDB, to the files `map-data --data <dir>`
 * of the crawler reads. MongoDB and the parts of the database are not changed.
 *
 * Usage: export-crawled --out <dir> [--scraper name]
 *   --out      The folder, which gets parts/<brand>/<product>.json.
 *   --scraper  Only the parts of this scraper, e.g. intel.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";

import { RawPartClass, RawPartSchema } from "../crawler/entities/RawPart.entity";
import { groupRawParts, newestCrawlFirst } from "../crawler/raw-parts";
import { mongoUri } from "../utils/mongo-uri";

async function main() {
  const { values } = parseArgs({
    options: { out: { type: "string" }, scraper: { type: "string" } },
  });
  if (!values.out) throw new Error("--out is required: the folder to write the files to");

  await mongoose.connect(mongoUri((key) => process.env[key]));
  const stored = await mongoose
    .model(RawPartClass.name, RawPartSchema)
    .find(values.scraper ? { scraper: values.scraper } : {})
    .sort({ _id: 1 })
    .lean();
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
  .finally(() => mongoose.disconnect());

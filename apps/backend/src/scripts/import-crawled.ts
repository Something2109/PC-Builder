import mongoose from "mongoose";
/**
 * Keep the crawled files of a data folder in MongoDB, beside the parts the crawler server found.
 * The files are not changed. A page which is already kept gets the records of the files.
 *
 * Usage: import-crawled --data <dir> [--apply] [--scraper name]
 *   --data     The folder with parts/<brand>/<product>.json.
 *   --apply    Keep the records. Without it, only tell what would happen.
 *   --scraper  Only the parts of this scraper, e.g. intel.
 */
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";

import { RawPartClass, RawPartSchema } from "../crawler/entities/RawPart.entity";
import { readRawParts, saveRawParts } from "../crawler/raw-parts";
import { mongoUri } from "../utils/mongo-uri";

const BATCH = 500;

async function main() {
  const { values } = parseArgs({
    options: {
      data: { type: "string" },
      apply: { type: "boolean", default: false },
      scraper: { type: "string" },
    },
  });
  if (!values.data) throw new Error("--data is required: the folder with the crawled files");

  await mongoose.connect(mongoUri((key) => process.env[key]));
  const model = mongoose.model(RawPartClass.name, RawPartSchema);
  await model.init();
  const before = await model.countDocuments();

  const sessionId = `files-${new Date().toISOString()}`;
  let total = 0;
  const root = path.join(values.data, "parts");
  for (const folder of await readdir(root)) {
    for (const file of await readdir(path.join(root, folder))) {
      if (!file.endsWith(".json")) continue;
      const content: unknown = JSON.parse(await readFile(path.join(root, folder, file), "utf8"));
      const parts = readRawParts(folder, file, content, sessionId);
      if (parts.length === 0) {
        console.warn(`${folder}/${file}: left out, it has no records of a product`);
        continue;
      }
      if (values.scraper && parts[0].scraper !== values.scraper) continue;

      for (let start = 0; values.apply && start < parts.length; start += BATCH) {
        await saveRawParts(model, parts.slice(start, start + BATCH));
      }
      total += parts.length;
      const unknown = parts.filter(({ url }) => !url).length;
      console.info(
        `${folder}/${file}: ${parts.length} records${unknown ? `, ${unknown} without a page` : ""}`
      );
    }
  }

  console.info(`${total} records, ${before} kept before, ${await model.countDocuments()} now`);
  if (!values.apply) console.info("Nothing was saved. Use --apply to keep the records.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());

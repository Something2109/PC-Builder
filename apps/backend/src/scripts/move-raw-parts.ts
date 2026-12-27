/**
 * Copy the crawled parts kept in MongoDB to MySQL, where the backend now reads them. Run it once,
 * after the migrations. MongoDB is not changed, and running it again adds nothing twice.
 *
 * Usage: move-raw-parts [--apply]
 *   --apply  Save the parts. Without it, only tell what would happen.
 */
import mongoose from "mongoose";
import { parseArgs } from "node:util";

import { Connection } from "@/models/Connection";
import RawPartModel from "@/models/crawler/RawPart.entity";

import { MongoRawPart, moveRawParts } from "../crawler/move-raw-parts";
import { mongoUri } from "../utils/mongo-uri";

async function main() {
  const { values } = parseArgs({ options: { apply: { type: "boolean", default: false } } });
  Connection.options.logging = false;

  await mongoose.connect(mongoUri((key) => process.env[key]));
  const stored = mongoose.connection.collection<MongoRawPart>("raw_parts").find().sort({ _id: 1 });
  const { moved, skipped } = await moveRawParts(RawPartModel, stored, values.apply);

  console.info(`${moved} parts to move, ${skipped} left out as their page was crawled since`);
  console.info(
    values.apply
      ? `Saved: MySQL now has ${await RawPartModel.count()} parts.`
      : "Nothing was saved. Use --apply to save the parts."
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => Promise.all([mongoose.disconnect(), Connection.close()]));

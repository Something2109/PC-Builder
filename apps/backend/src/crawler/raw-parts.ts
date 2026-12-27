import { CrawledPart } from "@pc-builder/shared/crawler";
import { Model } from "mongoose";
import { createHash } from "node:crypto";

import { RawPartClass } from "./entities/RawPart.entity";

/** The folders of the mappers which are not named after the scraper. */
const FOLDERS: Record<string, string> = { asus: "odinapiasus", intel: "arkintel" };

export const rawPartWrites = (parts: CrawledPart[]) =>
  parts.map(({ scraper, product, url, sessionId, record }) => {
    const text = JSON.stringify(record);
    const hash = createHash("sha256").update(text).digest("hex");
    return {
      updateOne: {
        filter: { scraper, product, url, hash },
        update: { $set: { sessionId, record: text } },
        upsert: true,
      },
    };
  });

/** Keep the parts of a batch, in place of what their pages said in the earlier crawls. */
export async function saveRawParts(model: Model<RawPartClass>, parts: CrawledPart[]) {
  await model.bulkWrite(rawPartWrites(parts));

  const crawls = new Map<string, CrawledPart[]>();
  for (const part of parts) {
    const key = JSON.stringify([part.scraper, part.product, part.sessionId]);
    crawls.set(key, [...(crawls.get(key) ?? []), part]);
  }
  for (const list of crawls.values()) {
    const [{ scraper, product, sessionId }] = list;
    await model.deleteMany({
      ...{ scraper, product, sessionId: { $ne: sessionId } },
      url: { $in: [...new Set(list.map(({ url }) => url))] },
    });
  }
}

/** The records of each file the mappers read, by its path in the data folder. */
export function groupRawParts(stored: Pick<RawPartClass, "scraper" | "product" | "record">[]) {
  const files = new Map<string, unknown[]>();
  for (const { scraper, product, record } of stored) {
    const file = `parts/${FOLDERS[scraper] ?? scraper}/${product}.json`;
    if (!files.has(file)) files.set(file, []);
    files.get(file)!.push(JSON.parse(record));
  }
  return files;
}

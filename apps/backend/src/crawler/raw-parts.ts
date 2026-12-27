import { CrawledPart } from "@pc-builder/shared/crawler";
import { Products } from "@pc-builder/shared/part";
import { Model } from "mongoose";
import { createHash } from "node:crypto";

import { RawPartClass } from "./entities/RawPart.entity";

/** The folders of the mappers which are not named after the scraper. */
const FOLDERS: Record<string, string> = { asus: "odinapiasus", intel: "arkintel" };

/** The records crawled long ago do not all tell their page. */
export type RawPart = Omit<CrawledPart, "url"> & { url?: string };

export const rawPartWrites = (parts: RawPart[]) =>
  parts.map(({ scraper, product, url, sessionId, record }) => {
    const text = JSON.stringify(record);
    const hash = createHash("sha256").update(text).digest("hex");
    return {
      updateOne: {
        filter: { scraper, product, url: url ?? null, hash },
        update: { $set: { sessionId, record: text } },
        upsert: true,
      },
    };
  });

/** Keep the parts of a batch, in place of what their pages said in the earlier crawls. */
export async function saveRawParts(model: Model<RawPartClass>, parts: RawPart[]) {
  await model.bulkWrite(rawPartWrites(parts));

  const crawls = new Map<string, RawPart[]>();
  for (const part of parts) {
    if (!part.url) continue;
    const key = JSON.stringify([part.scraper, part.product, part.sessionId]);
    crawls.set(key, [...(crawls.get(key) ?? []), part]);
  }
  for (const list of crawls.values()) {
    const [{ scraper, product, sessionId }] = list;
    await model.deleteMany({
      ...{ scraper, product, sessionId: { $ne: sessionId } },
      url: { $in: [...new Set(list.map(({ url }) => url!))] },
    });
  }
}

/** The records of a file of the data folder, `parts/<folder>/<file>`, as parts to keep. */
export function readRawParts(
  folder: string,
  file: string,
  content: unknown,
  sessionId: string
): RawPart[] {
  const product = Object.values(Products).find((name) => file === `${name}.json`);
  if (!product || !Array.isArray(content)) return [];

  const scraper = Object.keys(FOLDERS).find((name) => FOLDERS[name] === folder) ?? folder;
  return content
    .filter((record) => record && typeof record === "object" && !Array.isArray(record))
    .map((record) => ({
      ...{ scraper, sessionId, product, record },
      ...(typeof record.url === "string" && { url: record.url }),
    }));
}

/** The mappers keep the first of two records of a part, which has to be the one of the last crawl. */
export function newestCrawlFirst<T extends Pick<RawPartClass, "sessionId" | "updatedAt">>(
  stored: T[]
): T[] {
  const last = new Map<string, number>();
  for (const { sessionId, updatedAt } of stored) {
    last.set(sessionId, Math.max(last.get(sessionId) ?? 0, updatedAt.getTime()));
  }
  return [...stored].sort((a, b) => last.get(b.sessionId)! - last.get(a.sessionId)!);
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

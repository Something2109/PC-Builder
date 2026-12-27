import type RawPartModel from "@/models/crawler/RawPart.entity";

import { CrawledPart } from "@pc-builder/shared/crawler";
import { Products } from "@pc-builder/shared/part";
import { createHash } from "node:crypto";
import { Op } from "sequelize";

/** The folders of the mappers which are not named after the scraper. */
const FOLDERS: Record<string, string> = { asus: "odinapiasus", intel: "arkintel" };

/** The records crawled long ago do not all tell their page. */
export type RawPart = Omit<CrawledPart, "url"> & { url?: string };

/** What makes a kept part unique. The page is part of it, as null when it is not known. */
export const rawPartHash = (
  scraper: string,
  product: Products,
  url: string | null,
  record: string
) =>
  createHash("sha256")
    .update(JSON.stringify([scraper, product, url, record]))
    .digest("hex");

/** Keep the parts of a batch, in place of what their pages said in the earlier crawls. */
export async function saveRawParts(model: typeof RawPartModel, parts: RawPart[]) {
  const rows = parts.map(({ scraper, product, url = null, sessionId, record }) => {
    const text = JSON.stringify(record);
    const hash = rawPartHash(scraper, product, url, text);
    return { scraper, product, url, hash, record: text, sessionId };
  });
  await model.bulkCreate(rows, { updateOnDuplicate: ["sessionId", "updatedAt"] });

  const crawls = new Map<string, RawPart[]>();
  for (const part of parts) {
    if (!part.url) continue;
    const key = JSON.stringify([part.scraper, part.product, part.sessionId]);
    crawls.set(key, [...(crawls.get(key) ?? []), part]);
  }
  for (const list of crawls.values()) {
    const [{ scraper, product, sessionId }] = list;
    await model.destroy({
      where: {
        ...{ scraper, product, sessionId: { [Op.ne]: sessionId } },
        url: [...new Set(list.map(({ url }) => url!))],
      },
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
export function newestCrawlFirst<T extends Pick<RawPartModel, "sessionId" | "updatedAt">>(
  stored: T[]
): T[] {
  const last = new Map<string, number>();
  for (const { sessionId, updatedAt } of stored) {
    last.set(sessionId, Math.max(last.get(sessionId) ?? 0, updatedAt.getTime()));
  }
  return [...stored].sort((a, b) => last.get(b.sessionId)! - last.get(a.sessionId)!);
}

/** The records of each file the mappers read, by its path in the data folder. */
export function groupRawParts(stored: Pick<RawPartModel, "scraper" | "product" | "record">[]) {
  const files = new Map<string, unknown[]>();
  for (const { scraper, product, record } of stored) {
    const file = `parts/${FOLDERS[scraper] ?? scraper}/${product}.json`;
    if (!files.has(file)) files.set(file, []);
    files.get(file)!.push(JSON.parse(record));
  }
  return files;
}

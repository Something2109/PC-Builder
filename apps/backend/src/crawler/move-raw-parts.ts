import type RawPartModel from "@/models/crawler/RawPart.entity";

import { rawPartHash } from "./raw-parts";

const BATCH = 500;

/** A part as MongoDB kept it. */
export type MongoRawPart = Pick<
  RawPartModel,
  "scraper" | "product" | "url" | "record" | "sessionId" | "createdAt" | "updatedAt"
>;

const pageKey = ({ scraper, product, url }: Pick<RawPartModel, "scraper" | "product" | "url">) =>
  JSON.stringify([scraper, product, url]);

/**
 * Copy the parts of MongoDB, with their crawls and their dates. It can run again: a part is kept
 * once. The pages which were crawled since are left out, as they have newer records.
 */
export async function moveRawParts(
  model: typeof RawPartModel,
  parts: Iterable<MongoRawPart> | AsyncIterable<MongoRawPart>,
  apply: boolean
) {
  const kept = await model.findAll({
    attributes: ["scraper", "product", "url", "sessionId", "updatedAt"],
    raw: true,
  });
  const pages = new Map<string, MongoRawPart>();
  for (const part of kept) {
    const last = pages.get(pageKey(part));
    if (part.url && !(last && last.updatedAt >= part.updatedAt)) pages.set(pageKey(part), part);
  }

  const result = { moved: 0, skipped: 0 };
  let batch: object[] = [];
  const save = async () => {
    // A part which is already there is left as it is
    if (apply) await model.bulkCreate(batch as any[], { updateOnDuplicate: ["hash"] });
    result.moved += batch.length;
    batch = [];
  };

  for await (const part of parts) {
    const { scraper, product, url, record, sessionId, createdAt, updatedAt } = part;
    const page = pages.get(pageKey(part));
    if (page && page.sessionId !== sessionId && page.updatedAt > updatedAt) {
      result.skipped++;
      continue;
    }
    const hash = rawPartHash(scraper, product, url, record);
    batch.push({ scraper, product, url, hash, record, sessionId, createdAt, updatedAt });
    if (batch.length === BATCH) await save();
  }
  if (batch.length > 0) await save();
  return result;
}

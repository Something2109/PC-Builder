import { z } from "zod";

import { Products } from "./part";
import { RetailProductSchema } from "./retailer/Product";

export { Products };

export enum ScraperType {
  SELLERS = "sellers",
  PARTS = "parts",
}

export enum CrawlState {
  IDLE = "idle",
  CRAWLING = "crawling",
  STOPPED = "stopped",
  FAILED = "failed",
  COMPLETED = "completed",
}

const ProductSchema = z.enum(Products);

const ScraperTypeSchema = z.enum(ScraperType);

const CrawlStateSchema = z.enum(CrawlState);

export const SerializedErrorSchema = z.object({
  name: z.string(),
  message: z.string(),
  stack: z.string().optional(),
});

export const CrawlStartSchema = z.object({
  name: z.string(),
  products: z.array(ProductSchema).optional(),
  /** Leave out the pages of the parts saved in the database. The shops are always read again. */
  skipKnown: z.boolean().optional(),
});

export const CrawlStopSchema = z.object({
  name: z.string(),
});

export const CrawlTestSchema = z.object({
  name: z.string(),
  product: ProductSchema,
});

export const CrawlExtractSchema = z.object({
  name: z.string(),
  url: z.url(),
  product: ProductSchema,
});

export const CrawlIngestItemSchema = z.object({
  result: z.union([RetailProductSchema, z.record(z.string(), z.string())]),
  info: z.object({
    product: ProductSchema,
    url: z.url(),
  }),
});

export const CrawlIngestSchema = z.object({
  items: z.array(CrawlIngestItemSchema),
});

/** A part as the website of its brand describes it. */
export const CrawledPartSchema = z.object({
  scraper: z.string(),
  sessionId: z.string(),
  product: ProductSchema,
  url: z.url(),
  record: z.record(z.string(), z.unknown()),
});

export const CrawledPartsSchema = z.object({
  parts: z.array(CrawledPartSchema),
});

export const CrawlerProgressSchema = z.object({
  init: z.number(),
  fetch: z.number(),
  extract: z.number(),
  parse: z.number(),
  success: z.number(),
  failed: z.number(),
});

export const CrawlerSessionSchema = z.object({
  sessionId: z.string().optional(),
  name: z.string(),
  domain: z.string(),
  type: ScraperTypeSchema,
  products: z.array(ProductSchema),
  state: CrawlStateSchema,
  progress: CrawlerProgressSchema,
  errors: z.array(SerializedErrorSchema),
  startTime: z.union([z.date(), z.string()]),
  endTime: z.union([z.date(), z.string()]).optional(),
});

export const CrawlProcessLogSchema = z.object({
  sessionId: z.string(),
  scraperName: z.string(),
  product: ProductSchema,
  url: z.string(),
  status: z.enum(["SUCCESS", "FAILED"]),
  fetchStage: z.object({
    statusCode: z.number(),
    responseTimeMs: z.number(),
    rawPayload: z.string().optional(),
  }),
  extractStage: z.object({
    success: z.boolean(),
    itemsCount: z.number(),
    extractedItems: z.array(z.record(z.string(), z.any())).optional(),
  }),
  parseStage: z.object({
    success: z.boolean(),
    parsedResult: z.any().optional(),
  }),
  errorDetails: z
    .object({
      stage: z.string(),
      message: z.string(),
      stack: z.string().optional(),
    })
    .optional(),
  createdAt: z.union([z.date(), z.string()]).optional(),
});

export const CrawlTraceIngestSchema = z.object({
  traces: z.array(CrawlProcessLogSchema),
});

/** The filters of the stored traces. Plain strings only, as they go in a database query. */
export const CrawlTraceQuerySchema = z.object({
  sessionId: z.string().optional(),
  scraperName: z.string().optional(),
  product: z.string().optional(),
  status: z.string().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(200).default(50),
});

export const ScraperInfoSchema = z.object({
  name: z.string(),
  domain: z.string(),
  type: ScraperTypeSchema,
  supportedProducts: z.array(ProductSchema).optional(),
});

/** When the shops are crawled by themselves. */
export type CrawlSchedule = {
  /** Null when the schedule is off. */
  next: string | null;
  shops: string[];
  running: boolean;
  /** The mistake in the settings which turned it off. */
  error?: string;
};

// Infer types from Zod schemas
export type SerializedError = z.infer<typeof SerializedErrorSchema>;
export type CrawlStartPayload = z.infer<typeof CrawlStartSchema>;
export type CrawlStopPayload = z.infer<typeof CrawlStopSchema>;
export type CrawlTestPayload = z.infer<typeof CrawlTestSchema>;
export type CrawlExtractPayload = z.infer<typeof CrawlExtractSchema>;
export type CrawlIngestItem = z.infer<typeof CrawlIngestItemSchema>;
export type CrawlIngestPayload = z.infer<typeof CrawlIngestSchema>;
export type CrawledPart = z.infer<typeof CrawledPartSchema>;
export type CrawledPartsPayload = z.infer<typeof CrawledPartsSchema>;
export type CrawlerProgress = z.infer<typeof CrawlerProgressSchema>;
export type CrawlerSession = z.infer<typeof CrawlerSessionSchema>;
export type ScraperInfo = z.infer<typeof ScraperInfoSchema>;
export type CrawlProcessLog = z.infer<typeof CrawlProcessLogSchema>;
export type CrawlTraceIngestPayload = z.infer<typeof CrawlTraceIngestSchema>;
export type CrawlTraceQuery = z.infer<typeof CrawlTraceQuerySchema>;

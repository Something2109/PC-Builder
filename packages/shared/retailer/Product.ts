import { z } from "zod";

import { Primitive } from "../interface";
import { Name as Products } from "../part/product";

export const RetailProductSchema = z.object({
  name: Primitive.String,
  price: Primitive.Number,
  link: Primitive.String.url(),
  img: Primitive.String.url().nullish(),
  availability: z.boolean(),
});

/** How the product of a shop was linked to a part of the catalog. */
export enum MatchStatus {
  /** Linked by the matcher, which had no doubt. */
  MATCHED = "matched",
  /** Some parts are close: a person has to choose. */
  REVIEW = "review",
  /** No part is close. */
  UNMATCHED = "unmatched",
  /** Linked by a person. */
  APPROVED = "approved",
  /** A person said that no part is the right one. */
  REJECTED = "rejected",
}

/** The answers of a person, which the matcher never changes. */
export const DECIDED_STATUSES = [MatchStatus.APPROVED, MatchStatus.REJECTED];

/** The links sure enough to be shown to everyone. */
export const PUBLIC_STATUSES = [MatchStatus.MATCHED, MatchStatus.APPROVED];

/**
 * A price not read again for this many days counts as out of stock: a shop does not tell
 * which products it removed.
 */
export const PRICE_DAYS = 14;

/** The most parts one request can ask the prices of: as many as a saved build has. */
export const MAX_OFFER_PARTS = 100;

/** `?parts=<id>,<id>` */
export const RetailOffersQuerySchema = z.object({
  parts: z
    .string()
    .transform((ids) => [...new Set(ids.split(","))])
    .pipe(z.array(z.uuid()).min(1).max(MAX_OFFER_PARTS)),
});

/** `?part=<id>` */
export const RetailHistoryQuerySchema = z.object({ part: z.uuid() });

export const RetailQuerySchema = z.object({
  status: z.enum(MatchStatus).optional(),
  product: z.enum(Products).optional(),
  name: z.string().trim().max(100).optional(),
});

export const RetailDecisionSchema = z.object({
  link: z.url().max(255),
  /** The part, or null when none is the right one. */
  partId: z.uuid().nullable(),
});

/** One row of a list of prices. */
export const RetailImportItemSchema = z.object({
  product: z.enum(Products),
  name: z.string().trim().min(1, "The name is missing.").max(255, "The name is too long."),
  // The column of the database is a signed integer.
  price: z.number().int().positive().max(2_147_483_647, "The price is too high."),
  // It becomes a link of a page: no `javascript:`.
  link: z
    .url({ protocol: /^https?$/, error: "The link has to start with https://." })
    .max(255, "The link is too long."),
  availability: z.boolean(),
});

/** The rows are sent in batches of this size. */
export const IMPORT_BATCH = 500;

export const RetailImportSchema = z.object({
  items: z.array(RetailImportItemSchema).min(1).max(IMPORT_BATCH),
});

export type RetailImportItem = z.infer<typeof RetailImportItemSchema>;
export type RetailImport = z.infer<typeof RetailImportSchema>;
/** How many products have each status. */
export type RetailImportResult = Record<MatchStatus, number>;

export type RetailQuery = z.infer<typeof RetailQuerySchema>;
export type RetailDecision = z.infer<typeof RetailDecisionSchema>;

export type RetailHistoryQuery = z.infer<typeof RetailHistoryQuerySchema>;
export type RetailOffersQuery = z.infer<typeof RetailOffersQuerySchema>;

/** Where a part is sold. `updatedAt` is the date of the price. */
export type RetailOffer = Pick<
  z.infer<typeof RetailProductSchema>,
  "name" | "price" | "link" | "availability"
> & { retailer: string; updatedAt: string };

/** By the id of the part. A part nobody sells is left out. */
export type RetailOffers = Record<string, RetailOffer[]>;

export type RetailPart = { id: string; name: string; slug: string };

/** A product of a shop, with the parts it may be. */
export type RetailProductRecord = RetailProductType & {
  retailer: string;
  product: Products | null;
  status: MatchStatus;
  part: RetailPart | null;
  candidates: (RetailPart & { score: number })[];
};

export type RetailProductType = z.infer<typeof RetailProductSchema>;

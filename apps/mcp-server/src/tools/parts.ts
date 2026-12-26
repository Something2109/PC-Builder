import { z } from "zod";

import { apiPath } from "../backend/client";
import { defineTool } from "./define";
import {
  DEFAULT_PAGE_LIMIT,
  FiltersSchema,
  PaginationShape,
  ProductSchema,
  SearchSchema,
} from "./schemas";

const listParts = defineTool({
  name: "list_parts",
  title: "List parts",
  description:
    "Search the PC parts catalog, optionally within one product category, with filters, " +
    "sorting and pagination. Returns { total, list } with a summary of each part.",
  inputSchema: z.object({
    product: ProductSchema.optional().describe("Product category; omit to search every category"),
    q: SearchSchema,
    filters: FiltersSchema,
    sort_key: z.string().min(1).optional().describe("Attribute to sort by, such as name or price"),
    sort_order: z.enum(["asc", "desc"]).optional().describe("Sort direction (default: asc)"),
    ...PaginationShape,
  }),
  handler: ({ product, q, filters, sort_key, sort_order, page, limit }, { backend }) =>
    backend.get(apiPath("part", product), {
      ...filters,
      q,
      sort_key,
      sort_order,
      page,
      limit: limit ?? DEFAULT_PAGE_LIMIT,
    }),
});

const MAX_DETAILED_PARTS = 5;

const getPartDetails = defineTool({
  name: "get_part_details",
  title: "Get part details",
  description:
    `Get the full specifications of 1 to ${MAX_DETAILED_PARTS} parts of one category; pass several ` +
    "IDs to compare them side by side. Parts that cannot be found are listed under not_found.",
  inputSchema: z.object({
    product: ProductSchema.describe("Product category of the parts"),
    ids: z
      .array(z.string().min(1))
      .min(1)
      .max(MAX_DETAILED_PARTS)
      .describe("IDs or slugs of the parts"),
  }),
  handler: async ({ product, ids }, { backend }) => {
    const unique = [...new Set(ids)];
    const results = await Promise.allSettled(
      unique.map((id) => backend.get(apiPath("part", product, id)))
    );

    const parts: unknown[] = [];
    const notFound: { id: string; error: string }[] = [];
    results.forEach((result, index) => {
      if (result.status === "fulfilled") parts.push(result.value);
      else notFound.push({ id: unique[index], error: errorText(result.reason) });
    });

    // Nothing found: report the first failure as the tool error.
    if (parts.length === 0) throw (results[0] as PromiseRejectedResult).reason;

    return { parts, not_found: notFound };
  },
});

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

const listFilters = defineTool({
  name: "list_filters",
  title: "List filters",
  description:
    "List the filter attributes of a product category and the values they can take: a list of " +
    "values for text attributes, [min, max] for numbers, and { id, name } for brand and series. " +
    "Passing filters narrows the values to the parts that still match them.",
  inputSchema: z.object({
    product: ProductSchema.optional().describe(
      "Product category; omit for the attributes every part has, such as brand"
    ),
    filters: FiltersSchema,
  }),
  handler: ({ product, filters }, { backend }) =>
    backend.get(apiPath("part", "filter", product), filters),
});

export const partTools = [listParts, getPartDetails, listFilters];

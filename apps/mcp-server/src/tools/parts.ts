import { z } from "zod";

import { apiPath } from "../backend/client";
import { defineTool, ToolInputError } from "./define";
import {
  DEFAULT_PAGE_LIMIT,
  FiltersSchema,
  PaginationShape,
  ProductSchema,
  SearchSchema,
} from "./schemas";

export const listParts = defineTool({
  name: "list_parts",
  title: "List parts",
  description:
    "Search the PC parts catalog, optionally within one product category, with filters, " +
    "sorting and pagination. Returns { total, list } with a summary of each part.",
  inputSchema: z.object({
    product: ProductSchema.optional().describe("Product category; omit to search every category"),
    q: SearchSchema,
    filters: FiltersSchema,
    sort_key: z.string().min(1).optional().describe("Attribute to sort by, such as name"),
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

export const getPartDetails = defineTool({
  name: "get_part_details",
  title: "Get part details",
  description: "Get the full specifications of one part.",
  inputSchema: z.object({
    product: ProductSchema.describe("Product category of the part"),
    id: z.string().min(1).describe("The part's ID or slug"),
  }),
  handler: ({ product, id }, { backend }) => backend.get(apiPath("part", product, id)),
});

export const MAX_COMPARED_PARTS = 5;

export const compareParts = defineTool({
  name: "compare_parts",
  title: "Compare parts",
  description:
    `Get the full specifications of 2 to ${MAX_COMPARED_PARTS} parts of one category side by side. ` +
    "Parts that cannot be found are listed under not_found instead of failing the call.",
  inputSchema: z.object({
    product: ProductSchema.describe("Product category of the parts"),
    ids: z
      .array(z.string().min(1))
      .min(2)
      .max(MAX_COMPARED_PARTS)
      .describe("IDs or slugs of the parts to compare"),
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

    // Nothing to compare: report the first failure as the tool error.
    if (parts.length === 0) throw (results[0] as PromiseRejectedResult).reason;

    return { parts, not_found: notFound };
  },
});

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export const listFilters = defineTool({
  name: "list_filters",
  title: "List filters",
  description:
    "List the filter attributes of a product category and the values each one can take. " +
    "Use the keys and values as `filters` in list_parts and get_suitable_parts. " +
    "Passing filters narrows the values to the parts that still match them.",
  inputSchema: z.object({
    product: ProductSchema.optional().describe(
      "Product category; omit for the attributes every part has, such as brand"
    ),
    attribute: z.string().min(1).optional().describe("Return only this attribute; needs a product"),
    filters: FiltersSchema,
  }),
  handler: async ({ product, attribute, filters }, { backend }) => {
    if (attribute && !product) {
      throw new ToolInputError("`attribute` needs a `product`.");
    }
    return backend.get(apiPath("part", "filter", product, attribute), filters);
  },
});

export const partTools = [listParts, getPartDetails, compareParts, listFilters];

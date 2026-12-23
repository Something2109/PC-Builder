import { z } from "zod";

import { apiPath } from "../backend/client";
import { defineTool } from "./define";
import { MAX_PAGE_LIMIT, PaginationShape } from "./schemas";

// Brands and series are small records, so these lists return a full page by default.

export const listBrands = defineTool({
  name: "list_brands",
  title: "List brands",
  description:
    "List the brands with their numeric IDs. The `brand` filter of list_parts and " +
    "list_filters uses these IDs, so use this to turn a brand name into an ID and back.",
  inputSchema: z.object({ ...PaginationShape }),
  handler: ({ page, limit }, { backend }) =>
    backend.get(apiPath("brand"), { page, limit: limit ?? MAX_PAGE_LIMIT }),
});

export const listSeries = defineTool({
  name: "list_series",
  title: "List series",
  description:
    "List product series (such as Ryzen 7 or GeForce RTX 40) with their numeric IDs, " +
    "optionally for one brand. The `series` filter of list_parts uses these IDs.",
  inputSchema: z.object({
    brand_id: z.number().int().positive().optional().describe("Only the series of this brand"),
    ...PaginationShape,
  }),
  handler: ({ brand_id, page, limit }, { backend }) =>
    backend.get(apiPath("series"), {
      brandId: brand_id,
      page,
      limit: limit ?? MAX_PAGE_LIMIT,
    }),
});

export const catalogTools = [listBrands, listSeries];

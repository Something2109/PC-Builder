import { z } from "zod";

import { apiPath } from "../backend/client";
import { defineTool } from "./define";
import {
  BuildListSchema,
  DEFAULT_PAGE_LIMIT,
  FiltersSchema,
  PaginationShape,
  PriceAndSortShape,
  ProductSchema,
  SearchSchema,
} from "./schemas";

const getBuildDetails = defineTool({
  name: "get_build_details",
  title: "Get build details",
  description:
    "Look up every part of a build list at once and return a summary of each, by category. " +
    "Use it for a build list whose parts you do not know yet.",
  inputSchema: z.object({ build_list: BuildListSchema }),
  handler: ({ build_list }, { backend }) => backend.post(apiPath("build"), build_list),
});

const validateBuild = defineTool({
  name: "validate_build",
  title: "Validate build",
  description:
    "Check a build list for compatibility problems, such as a CPU socket that does not fit " +
    "the mainboard, too little PSU wattage or parts that do not fit in the case.",
  inputSchema: z.object({ build_list: BuildListSchema }),
  handler: ({ build_list }, { backend }) => backend.post(apiPath("build", "validate"), build_list),
});

const getSuitableParts = defineTool({
  name: "get_suitable_parts",
  title: "Get suitable parts",
  description:
    "Find parts of one product category that are compatible with the parts already in the " +
    "build list, with the price limits and sorting of list_parts. Returns { total, list } " +
    "like list_parts.",
  inputSchema: z.object({
    product: ProductSchema.describe("Product category to find parts for"),
    build_list: BuildListSchema,
    q: SearchSchema,
    filters: FiltersSchema,
    ...PriceAndSortShape,
    ...PaginationShape,
  }),
  handler: ({ product, build_list, filters, limit, ...query }, { backend }) =>
    backend.post(apiPath("build", product), build_list, {
      ...filters,
      ...query,
      limit: limit ?? DEFAULT_PAGE_LIMIT,
    }),
});

export const buildTools = [getBuildDetails, validateBuild, getSuitableParts];

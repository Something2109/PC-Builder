import { z } from "zod";

import { apiPath } from "../backend/client";
import { defineTool } from "./define";
import {
  BuildListSchema,
  DEFAULT_PAGE_LIMIT,
  FiltersSchema,
  PaginationShape,
  ProductSchema,
  SearchSchema,
} from "./schemas";

export const getBuildDetails = defineTool({
  name: "get_build_details",
  title: "Get build details",
  description: "Look up every part selected in a build list and return their details.",
  inputSchema: z.object({ build_list: BuildListSchema }),
  handler: ({ build_list }, { backend }) => backend.post(apiPath("build"), build_list),
});

export const validateBuild = defineTool({
  name: "validate_build",
  title: "Validate build",
  description:
    "Check a build list for compatibility problems, such as a CPU socket that does not fit " +
    "the mainboard, too little PSU wattage or parts that do not fit in the case.",
  inputSchema: z.object({ build_list: BuildListSchema }),
  handler: ({ build_list }, { backend }) => backend.post(apiPath("build", "validate"), build_list),
});

export const getSuitableParts = defineTool({
  name: "get_suitable_parts",
  title: "Get suitable parts",
  description:
    "Find parts of one product category that are compatible with the parts already in the " +
    "build list. Returns { total, list } like list_parts.",
  inputSchema: z.object({
    product: ProductSchema.describe("Product category to find parts for"),
    build_list: BuildListSchema,
    q: SearchSchema,
    filters: FiltersSchema,
    ...PaginationShape,
  }),
  handler: ({ product, build_list, q, filters, page, limit }, { backend }) =>
    backend.post(apiPath("build", product), build_list, {
      ...filters,
      q,
      page,
      limit: limit ?? DEFAULT_PAGE_LIMIT,
    }),
});

export const buildTools = [getBuildDetails, validateBuild, getSuitableParts];

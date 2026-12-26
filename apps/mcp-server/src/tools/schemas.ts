import { Build, Products } from "@pc-builder/shared";
import { z } from "zod";

const MAX_PAGE_LIMIT = 50;
export const DEFAULT_PAGE_LIMIT = 10;

export const ProductSchema = z.enum(Products);

export const PaginationShape = {
  page: z.number().int().positive().optional().describe("Page number, starting at 1 (default: 1)"),
  limit: z
    .number()
    .int()
    .positive()
    .max(MAX_PAGE_LIMIT)
    .optional()
    .describe(`Items per page, at most ${MAX_PAGE_LIMIT} (default: ${DEFAULT_PAGE_LIMIT})`),
};

export const SearchSchema = z
  .string()
  .min(1)
  .optional()
  .describe("Text to search for in the part name");

const FilterValue = z.union([z.string(), z.number()]);

export const FiltersSchema = z
  .record(z.string(), z.union([FilterValue, z.array(FilterValue)]))
  .optional()
  .describe(
    "Attribute filters, such as { socket: 'AM5', brand: 3 }. Call list_filters for the valid " +
      "keys and values. Text: a value or a list of values, matching any of them. " +
      "brand and series: the numeric id from list_filters. " +
      "Numbers: [min, max] for a range; a single number means at most that value."
  );

/**
 * The build list the backend accepts, taken from the shared schema so the two never drift.
 * `gpu` is left out: a build holds graphic cards, not bare GPU chips.
 */
export const BuildListSchema = Build.default.Schema.omit({ [Products.GPU]: true }).describe(
  "The selected parts: each product category maps to a part ID, or to a list of IDs for " +
    "graphic_card, ram, ssd, hdd and fan. IDs come from list_parts or get_suitable_parts."
);

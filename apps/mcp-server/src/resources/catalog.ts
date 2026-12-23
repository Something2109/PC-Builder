import { Part, Products } from "@pc-builder/shared";
import { z } from "zod";

import { Registrar } from "../tools/define";
import { BuildListSchema } from "../tools/schemas";

export const PRODUCTS_URI = "pc-builder://products";

export interface ProductCategory {
  product: Products;
  label: string;
  /** How the category appears in a build list: one ID, a list of IDs, or not at all. */
  build_slot: "single" | "list" | null;
  filters: { key: string; label: string }[];
}

function buildSlot(product: Products): ProductCategory["build_slot"] {
  const field = (BuildListSchema.shape as Record<string, z.ZodOptional | undefined>)[product];
  if (!field) return null;
  return field.unwrap() instanceof z.ZodArray ? "list" : "single";
}

/** Every product category, built from the shared definitions so it stays current. */
export function productCategories(): ProductCategory[] {
  return Object.values(Products).map((product) => {
    const labels = Part.Product.AttributeLabels[product] ?? {};
    return {
      product,
      label: Part.Product.Label[product],
      build_slot: buildSlot(product),
      filters: Object.keys(Part.Mapping.ProductToInfo[product] ?? {}).map((key) => ({
        key,
        label: labels[key] ?? key,
      })),
    };
  });
}

export const productsResource: Registrar = (server) => {
  server.registerResource(
    "product-categories",
    PRODUCTS_URI,
    {
      title: "Product categories",
      description:
        "Every product category with its label, how it fits in a build list and its " +
        "filter attributes. brand and series filters apply to every category.",
      mimeType: "application/json",
    },
    (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: "application/json",
          text: JSON.stringify({ categories: productCategories() }),
        },
      ],
    })
  );
};

export const allResources: Registrar[] = [productsResource];

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { z } from "zod";

import {
  BuildListSchema,
  DEFAULT_PAGE_LIMIT,
  FiltersSchema,
  PaginationShape,
  PriceAndSortShape,
  ProductSchema,
  SearchSchema,
} from "../src/tools/schemas";

describe("tool schemas", () => {
  it("ProductSchema accepts known product categories and rejects unknown ones", () => {
    assert.equal(ProductSchema.safeParse("cpu").success, true);
    assert.equal(ProductSchema.safeParse("graphic_card").success, true);
    assert.equal(ProductSchema.safeParse("mainboard").success, true);
    assert.equal(ProductSchema.safeParse("monitor").success, false);
    assert.equal(ProductSchema.safeParse("").success, false);
  });

  it("PaginationShape allows optional values and enforces positive bounds", () => {
    const schema = z.object(PaginationShape);

    assert.equal(DEFAULT_PAGE_LIMIT, 10);
    assert.equal(schema.safeParse({}).success, true);
    assert.equal(schema.safeParse({ page: 1, limit: 50 }).success, true);

    assert.equal(schema.safeParse({ page: 0 }).success, false);
    assert.equal(schema.safeParse({ page: -1 }).success, false);
    assert.equal(schema.safeParse({ page: 1.5 }).success, false);

    assert.equal(schema.safeParse({ limit: 0 }).success, false);
    assert.equal(schema.safeParse({ limit: -5 }).success, false);
    assert.equal(schema.safeParse({ limit: 1.5 }).success, false);
    assert.equal(schema.safeParse({ limit: 51 }).success, false);
  });

  it("SearchSchema accepts undefined or non-empty strings", () => {
    assert.equal(SearchSchema.safeParse(undefined).success, true);
    assert.equal(SearchSchema.safeParse("ryzen").success, true);
    assert.equal(SearchSchema.safeParse("").success, false);
  });

  it("PriceAndSortShape validates non-negative prices, non-empty sort_key and direction", () => {
    const schema = z.object(PriceAndSortShape);

    assert.equal(schema.safeParse({}).success, true);
    assert.equal(
      schema.safeParse({
        price_min: 0,
        price_max: 5_000_000,
        sort_key: "price",
        sort_order: "asc",
      }).success,
      true
    );
    assert.equal(schema.safeParse({ sort_order: "desc" }).success, true);

    assert.equal(schema.safeParse({ price_min: -1 }).success, false);
    assert.equal(schema.safeParse({ price_max: -100 }).success, false);
    assert.equal(schema.safeParse({ sort_key: "" }).success, false);
    assert.equal(schema.safeParse({ sort_order: "random" }).success, false);
  });

  it("FiltersSchema accepts scalar and array string/number values and rejects others", () => {
    assert.equal(FiltersSchema.safeParse(undefined).success, true);
    assert.equal(
      FiltersSchema.safeParse({
        socket: "AM5",
        brand: 3,
        cores: [6, 16],
        tags: ["wifi", "bluetooth"],
        mixed: ["a", 1],
      }).success,
      true
    );

    assert.equal(FiltersSchema.safeParse({ active: true }).success, false);
    assert.equal(FiltersSchema.safeParse({ nested: { a: 1 } }).success, false);
  });

  it("BuildListSchema matches single vs multi categories and omits gpu", () => {
    assert.equal("gpu" in BuildListSchema.shape, false);
    assert.equal("cpu" in BuildListSchema.shape, true);
    assert.equal("graphic_card" in BuildListSchema.shape, true);

    assert.equal(BuildListSchema.safeParse({}).success, true);
    assert.equal(
      BuildListSchema.safeParse({
        cpu: "cpu-1",
        mainboard: "mb-1",
        graphic_card: ["gc-1"],
        ram: ["ram-1", "ram-2"],
        ssd: ["ssd-1"],
        hdd: ["hdd-1"],
        fan: ["fan-1"],
        accessory: ["acc-1"],
      }).success,
      true
    );

    assert.equal(BuildListSchema.safeParse({ cpu: ["cpu-1"] }).success, false);
    assert.equal(BuildListSchema.safeParse({ ram: "ram-1" }).success, false);

    const parsed = BuildListSchema.parse({ cpu: "cpu-1", gpu: "bare-gpu" });
    assert.deepEqual(parsed, { cpu: "cpu-1" });
  });
});

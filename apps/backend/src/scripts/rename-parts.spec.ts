import type { planRenames as PlanRenames } from "./rename-parts";

import { Products } from "@pc-builder/shared/part";

// The script imports Connection, which checks env vars on load (no database is contacted).
process.env.DATABASE_NAME ??= "test";
process.env.DATABASE_HOST ??= "localhost";
process.env.DATABASE_PORT ??= "3306";
process.env.DATABASE_USERNAME ??= "test";
process.env.DATABASE_PASSWORD ??= "test";

describe("planRenames", () => {
  let planRenames: typeof PlanRenames;

  beforeAll(() => {
    planRenames = require("./rename-parts").planRenames;
  });

  it("counts changes per brand and keeps at most 5 examples", () => {
    const parts = [
      { id: "1", part: Products.FAN, name: "LT1 WH", brand: "Deepcool" },
      { id: "2", part: Products.FAN, name: "LT2 WH", brand: "Deepcool" },
      { id: "3", part: Products.FAN, name: "LT3 WH", brand: "Deepcool" },
      { id: "4", part: Products.FAN, name: "LT4 WH", brand: "Deepcool" },
      { id: "5", part: Products.FAN, name: "LT5 WH", brand: "Deepcool" },
      { id: "6", part: Products.FAN, name: "LT6 WH", brand: "Deepcool" },
      { id: "7", part: Products.CPU, name: "Intel Core i5-12400", brand: "Intel" },
      { id: "8", part: Products.CPU, name: "Core® 7 Processor", brand: null },
      { id: "9", part: Products.CPU, name: "®™", brand: "Intel" },
    ];

    const plan = planRenames(parts);

    expect(plan.changes).toHaveLength(7);
    expect(plan.byBrand).toEqual([
      {
        brand: "(no brand)",
        count: 1,
        examples: [
          {
            id: "8",
            part: Products.CPU,
            name: "Core® 7 Processor",
            brand: null,
            nextName: "Core 7",
          },
        ],
      },
      {
        brand: "Deepcool",
        count: 6,
        examples: [1, 2, 3, 4, 5].map((n) => ({
          id: String(n),
          part: Products.FAN,
          name: `LT${n} WH`,
          brand: "Deepcool",
          nextName: `Deepcool LT${n} White`,
        })),
      },
    ]);
    expect(plan.collisions).toEqual([]);
  });

  it("reports groups of the same product type that converge from different names", () => {
    const parts = [
      { id: "1", part: Products.CPU, name: "Intel Core i5-12400", brand: "Intel" },
      { id: "2", part: Products.CPU, name: "Intel® Core™ i5-12400 Processor", brand: "Intel" },
      { id: "3", part: Products.GPU, name: "Intel® Core™ i5-12400 Processor", brand: "Intel" },
      { id: "4", part: Products.CASE, name: "MSI Same", brand: "MSI" },
      { id: "5", part: Products.CASE, name: "MSI Same", brand: "MSI" },
      { id: "6", part: Products.CASE, name: "MAG WH", brand: "MSI" },
      { id: "7", part: Products.CASE, name: "MSI MAG WHITE", brand: "MSI" },
    ];

    const plan = planRenames(parts);

    expect(plan.collisions).toEqual([
      {
        part: Products.CASE,
        nextName: "MSI MAG White",
        parts: [
          { id: "6", name: "MAG WH", brand: "MSI" },
          { id: "7", name: "MSI MAG WHITE", brand: "MSI" },
        ],
      },
      {
        part: Products.CPU,
        nextName: "Intel Core i5-12400",
        parts: [
          { id: "1", name: "Intel Core i5-12400", brand: "Intel" },
          { id: "2", name: "Intel® Core™ i5-12400 Processor", brand: "Intel" },
        ],
      },
    ]);
  });
});

describe("isStaleSlug", () => {
  let isStaleSlug: (name: string, slug: string) => boolean;

  beforeAll(() => {
    isStaleSlug = require("./rename-parts").isStaleSlug;
  });

  it.each([
    ["Intel Core i5-3230M", "intel-core-i5-3230m-bga1023", false],
    ["Asus TUF GAMING B560-PLUS WIFI", "asus-tuf-b560-plus-wifi", true],
  ])("%s / %s", (name, slug, stale) => {
    expect(isStaleSlug(name, slug)).toBe(stale);
  });
});

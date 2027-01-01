import { Primitive } from "@pc-builder/shared/interface";
import {
  AliasRegistry,
  Infos,
  Information,
  Products,
  fuzzyMatch,
  fuzzyMatchBasic,
  resolveBasicConflicts,
  resolveConflicts,
  scoreValueQuality,
} from "@pc-builder/shared/part";

describe("fuzzyMatch", () => {
  const registry = AliasRegistry.getInstance();
  const config = { levenshteinThreshold: 2, minSubstringLength: 2 };
  const totalCoresTarget = [{ info: Infos.CPU_SPEC, attribute: "total_cores" }];

  beforeEach(async () => {
    await registry.reset();
  });

  it("scores exact, alias, substring, and Levenshtein tiers in descending order", () => {
    expect(fuzzyMatch("totalcores", totalCoresTarget, registry, Products.CPU, config)).toEqual({
      target: totalCoresTarget[0],
      score: 100,
    });
    expect(fuzzyMatch("corecount", totalCoresTarget, registry, Products.CPU, config)).toEqual({
      target: totalCoresTarget[0],
      score: 90,
    });
    expect(fuzzyMatch("cores", totalCoresTarget, registry, Products.CPU, config)).toEqual({
      target: totalCoresTarget[0],
      score: 89,
    });
    expect(fuzzyMatch("totalcoresmax", totalCoresTarget, registry, Products.CPU, config)).toEqual({
      target: totalCoresTarget[0],
      score: 60,
    });
    expect(fuzzyMatch("maxcorecount", totalCoresTarget, registry, Products.CPU, config)).toEqual({
      target: totalCoresTarget[0],
      score: 50,
    });
    expect(fuzzyMatch("totalcoras", totalCoresTarget, registry, Products.CPU, config)).toEqual({
      target: totalCoresTarget[0],
      score: 39,
    });
    expect(fuzzyMatch("corecounx", totalCoresTarget, registry, Products.CPU, config)).toEqual({
      target: totalCoresTarget[0],
      score: 29,
    });
    expect(
      fuzzyMatch("zzzzzzzzz", totalCoresTarget, registry, Products.CPU, config)
    ).toBeUndefined();
  });

  it("uses the info name when matching _self targets", () => {
    const targets = registry.getProductTargets(Products.CPU);
    expect(fuzzyMatch("cpumemory", targets, registry, Products.CPU, config)).toEqual({
      target: { info: Infos.CPU_MEMORY, attribute: "_self" },
      score: 100,
    });
  });

  it("requires keys longer than minSubstringLength for substring matches", () => {
    const socketTarget = [{ info: Infos.CPU_SPEC, attribute: "socket" }];
    const strictConfig = { levenshteinThreshold: 0, minSubstringLength: 2 };

    expect(fuzzyMatch("so", socketTarget, registry, Products.CPU, strictConfig)).toBeUndefined();
  });
});

describe("fuzzyMatchBasic", () => {
  const registry = AliasRegistry.getInstance();
  const config = { levenshteinThreshold: 2, minSubstringLength: 2 };
  const basicTargets = registry.getBasicTargets();

  beforeEach(async () => {
    await registry.reset();
  });

  it("scores exact, alias, substring, and Levenshtein matches on basic targets", () => {
    expect(fuzzyMatchBasic("brand", basicTargets, registry, config)).toEqual({
      attribute: "brand",
      score: 100,
    });
    expect(fuzzyMatchBasic("vendor", basicTargets, registry, config)).toEqual({
      attribute: "brand",
      score: 88,
    });
    expect(fuzzyMatchBasic("mainbrand", basicTargets, registry, config)).toEqual({
      attribute: "brand",
      score: 60,
    });
    expect(fuzzyMatchBasic("manufacturername", basicTargets, registry, config)).toEqual({
      attribute: "brand",
      score: 49,
    });
    expect(fuzzyMatchBasic("brnad", basicTargets, registry, config)).toEqual({
      attribute: "brand",
      score: 38,
    });
    expect(fuzzyMatchBasic("vendox", ["brand"], registry, config)).toEqual({
      attribute: "brand",
      score: 29,
    });
    expect(fuzzyMatchBasic("zzzzzzzzz", basicTargets, registry, config)).toBeUndefined();
  });
});

describe("scoreValueQuality", () => {
  it("scores missing, placeholder, raw, unparseable, and parseable values", () => {
    expect(scoreValueQuality(undefined, "socket")).toBe(0);
    expect(scoreValueQuality(null, "socket")).toBe(0);
    expect(scoreValueQuality("N/A", "socket")).toBe(20);
    expect(scoreValueQuality("TBD", "socket")).toBe(20);
    expect(scoreValueQuality("   ", "socket")).toBe(20);
    expect(scoreValueQuality("LGA1700", "socket")).toBe(50);
    expect(scoreValueQuality("many", "total_cores", Primitive.Number)).toBe(50);
    expect(scoreValueQuality("16 cores", "total_cores", Primitive.Number)).toBe(100);
    expect(scoreValueQuality(0, "total_cores", Primitive.Number)).toBe(100);
  });
});

describe("resolveConflicts", () => {
  it("keeps all _self mappings and all mappings for array info schemas", () => {
    const selfMappings = [
      {
        rawKey: "USB Front",
        info: Infos.MAIN_USB,
        attribute: "_self",
        matchType: "alias" as const,
        matchScore: 90,
      },
      {
        rawKey: "USB Rear",
        info: Infos.MAIN_USB,
        attribute: "_self",
        matchType: "alias" as const,
        matchScore: 90,
      },
    ];
    const arrayMappings = [
      {
        rawKey: "Memory Speed 1",
        info: Infos.CPU_MEMORY,
        attribute: "speed",
        matchType: "alias" as const,
        matchScore: 90,
      },
      {
        rawKey: "Memory Speed 2",
        info: Infos.CPU_MEMORY,
        attribute: "speed",
        matchType: "alias" as const,
        matchScore: 90,
      },
    ];

    expect(resolveConflicts([...selfMappings, ...arrayMappings], {}, Information.DTO)).toEqual([
      ...selfMappings,
      ...arrayMappings,
    ]);
  });

  it("picks the candidate with the highest matchScore plus value quality", () => {
    const mappings = [
      {
        rawKey: "Socket",
        info: Infos.CPU_SPEC,
        attribute: "socket",
        matchType: "alias" as const,
        matchScore: 90,
      },
      {
        rawKey: "CPU Socket",
        info: Infos.CPU_SPEC,
        attribute: "socket",
        matchType: "alias" as const,
        matchScore: 90,
      },
    ];

    expect(resolveConflicts(mappings, { Socket: "N/A", "CPU Socket": "LGA1700" })).toEqual([
      mappings[1],
    ]);
  });

  it("gives the parse bonus to any non-placeholder string when given a ZodObject info schema", () => {
    const mappings = [
      {
        rawKey: "Total Cores",
        info: Infos.CPU_SPEC,
        attribute: "total_cores",
        matchType: "alias" as const,
        matchScore: 90,
      },
      {
        rawKey: "Core Count",
        info: Infos.CPU_SPEC,
        attribute: "total_cores",
        matchType: "fuzzy" as const,
        matchScore: 80,
      },
    ];

    expect(
      resolveConflicts(
        mappings,
        { "Total Cores": "invalid-number", "Core Count": "16" },
        Information.DTO
      )
    ).toEqual([mappings[0]]);
  });
});

describe("resolveBasicConflicts", () => {
  it("resolves duplicate basic mappings by combined matchScore and value quality", () => {
    const mappings = [
      {
        rawKey: "Brand",
        attribute: "brand",
        matchType: "alias" as const,
        matchScore: 90,
      },
      {
        rawKey: "Vendor",
        attribute: "brand",
        matchType: "alias" as const,
        matchScore: 90,
      },
      {
        rawKey: "Name",
        attribute: "product_name",
        matchType: "alias" as const,
        matchScore: 90,
      },
    ];

    expect(
      resolveBasicConflicts(mappings, {
        Brand: "TBD",
        Vendor: "Intel",
        Name: "Core i5-12400",
      })
    ).toEqual([mappings[1], mappings[2]]);
  });

  it("prefers a value that parses against an explicit basic schema", () => {
    const mappings = [
      {
        rawKey: "First",
        attribute: "count",
        matchType: "alias" as const,
        matchScore: 90,
      },
      {
        rawKey: "Second",
        attribute: "count",
        matchType: "alias" as const,
        matchScore: 90,
      },
    ];

    expect(
      resolveBasicConflicts(mappings, { First: "invalid", Second: "12" }, Primitive.Number)
    ).toEqual([mappings[1]]);
  });
});

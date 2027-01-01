import {
  AliasLearner,
  AliasRegistry,
  Infos,
  Information,
  Products,
  RawKeyResolver,
} from "@pc-builder/shared/part";

describe("RawKeyResolver.resolve", () => {
  const registry = AliasRegistry.getInstance();
  const learner = new AliasLearner();

  beforeEach(async () => {
    await registry.reset();
  });

  afterEach(async () => {
    await registry.reset();
  });

  it("classifies empty-normalized keys as unmatched and resolves basic and product aliases", async () => {
    const result = await RawKeyResolver.resolve(
      {
        "---": "ignored",
        Manufacturer: "Intel",
        Socket: "LGA1700",
        "Execution Units": "32",
        "Total Corez": "16",
      },
      Products.CPU,
      registry
    );

    expect(result.basic).toEqual([
      { rawKey: "Manufacturer", attribute: "brand", matchType: "alias", matchScore: 90 },
    ]);
    expect(result.info).toEqual([
      {
        rawKey: "Socket",
        info: Infos.CPU_SPEC,
        attribute: "socket",
        matchType: "alias",
        matchScore: 90,
      },
      {
        rawKey: "Execution Units",
        info: Infos.GPU_SPEC,
        attribute: "core_count",
        matchType: "alias",
        matchScore: 90,
      },
      {
        rawKey: "Execution Units",
        info: Infos.GPU_SPEC,
        attribute: "execution_unit",
        matchType: "alias",
        matchScore: 90,
      },
    ]);
    expect(result.unmatched).toEqual(["---", "Total Corez"]);
  });

  it("uses the learner on misses with matchScore 30 and hits the registry on subsequent calls", async () => {
    const first = await RawKeyResolver.resolve(
      { "Total Corez": "16" },
      Products.CPU,
      registry,
      learner
    );
    expect(first).toEqual({
      basic: [],
      info: [
        {
          rawKey: "Total Corez",
          info: Infos.CPU_SPEC,
          attribute: "total_cores",
          matchType: "fuzzy",
          matchScore: 30,
        },
      ],
      unmatched: [],
    });

    const second = await RawKeyResolver.resolve({ "Total Corez": "16" }, Products.CPU, registry);
    expect(second.info).toEqual([
      {
        rawKey: "Total Corez",
        info: Infos.CPU_SPEC,
        attribute: "total_cores",
        matchType: "alias",
        matchScore: 90,
      },
    ]);
  });

  it("routes fuzzy basic matches from the learner into basic mappings", async () => {
    const result = await RawKeyResolver.resolve(
      { "Product Brand": "Corsair" },
      Products.RAM,
      registry,
      learner
    );

    expect(result).toEqual({
      basic: [{ rawKey: "Product Brand", attribute: "brand", matchType: "fuzzy", matchScore: 30 }],
      info: [],
      unmatched: [],
    });
  });
});

describe("RawKeyResolver.resolveConflicts", () => {
  const registry = AliasRegistry.getInstance();

  beforeEach(async () => {
    await registry.reset();
  });

  it("deduplicates basic and object info conflicts while keeping unmatched keys", async () => {
    const raw = {
      Brand: "N/A",
      Manufacturer: "Intel",
      Socket: "TBD",
      "CPU Socket": "LGA1700",
      "???": "noise",
    };

    const resolved = await RawKeyResolver.resolve(raw, Products.CPU, registry);
    const deduped = RawKeyResolver.resolveConflicts(resolved, raw, Information.DTO);

    expect(deduped.basic).toEqual([
      { rawKey: "Manufacturer", attribute: "brand", matchType: "alias", matchScore: 90 },
    ]);
    expect(deduped.info).toEqual([
      {
        rawKey: "CPU Socket",
        info: Infos.CPU_SPEC,
        attribute: "socket",
        matchType: "alias",
        matchScore: 90,
      },
    ]);
    expect(deduped.unmatched).toEqual(["???"]);
  });
});

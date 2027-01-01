import { AliasLearner, AliasRegistry, Infos, Products } from "@pc-builder/shared/part";

describe("AliasLearner", () => {
  const registry = AliasRegistry.getInstance();
  const learner = new AliasLearner();

  beforeEach(async () => {
    await registry.reset();
  });

  afterEach(async () => {
    await registry.reset();
  });

  it("learns and registers a fuzzy product attribute alias when score is at least 30", async () => {
    const target = await learner.tryResolve("totalcorez", "Total Corez", Products.CPU, registry);

    expect(target).toEqual({ info: Infos.CPU_SPEC, attribute: "total_cores" });
    expect(registry.resolveKey(Products.CPU, "totalcorez")).toEqual([
      { info: Infos.CPU_SPEC, attribute: "total_cores" },
    ]);
  });

  it("registers a _self info alias when the best fuzzy match is an info target", async () => {
    const target = await learner.tryResolve(
      "cpumemoryinfo",
      "CPU Memory Info",
      Products.CPU,
      registry
    );

    expect(target).toEqual({ info: Infos.CPU_MEMORY, attribute: "_self" });
    expect(registry.getInfoAliases(Products.CPU, Infos.CPU_MEMORY)).toContain("CPU Memory Info");
    expect(registry.resolveKey(Products.CPU, "cpumemoryinfo")).toContainEqual({
      info: Infos.CPU_MEMORY,
      attribute: "_self",
    });
  });

  it("falls back to basic targets when product targets do not match", async () => {
    const target = await learner.tryResolve(
      "productbrand",
      "Product Brand",
      Products.RAM,
      registry
    );

    expect(target).toEqual({ info: "basic", attribute: "brand" });
    expect(registry.resolveBasicKey("productbrand")).toBe("brand");
  });

  it("rejects fuzzy matches whose score is below 30 without registering them", async () => {
    expect(await learner.tryResolve("ddrtipe", "DDR Tipe", Products.RAM, registry)).toBeUndefined();
    expect(registry.resolveKey(Products.RAM, "ddrtipe")).toBeUndefined();
    expect(
      await learner.tryResolve(
        "completelyunrelatedxyz",
        "Completely Unrelated XYZ",
        Products.RAM,
        registry
      )
    ).toBeUndefined();
  });

  describe("learnFromData", () => {
    it("only learns keys meeting the default minCount of 5 and skips covered keys", async () => {
      const records = [
        null as never,
        { "Total Corez": "8", Socketz: "AM5", "Total Cores": "8" },
        { "Total Corez": "8", Socketz: "AM5", "Total Cores": "8" },
        { "Total Corez": "8", Socketz: "AM5", "Total Cores": "8" },
        { "Total Corez": "8", Socketz: "AM5", "Total Cores": "8" },
        { "Total Corez": "8", "Total Cores": "8" },
      ];

      const learned = await learner.learnFromData(records, Products.CPU, registry);

      expect(learned).toEqual({
        [Infos.CPU_SPEC]: {
          total_cores: ["Total Corez"],
        },
      });
      expect(registry.resolveKey(Products.CPU, "totalcorez")).toEqual([
        { info: Infos.CPU_SPEC, attribute: "total_cores" },
      ]);
      expect(registry.resolveKey(Products.CPU, "socketz")).toBeUndefined();
    });

    it("registers basic aliases during batch learning while omitting them from the returned map", async () => {
      const records = [
        { "Product Brand": "Corsair", "Memory Speed": "5600" },
        { "Product Brand": "G.Skill", "Memory Speed": "6000" },
      ];

      const learned = await learner.learnFromData(records, Products.RAM, registry, 2);

      expect(learned).toEqual({});
      expect(registry.resolveBasicKey("productbrand")).toBe("brand");
    });
  });
});

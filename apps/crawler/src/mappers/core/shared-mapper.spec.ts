import {
  AliasLearner,
  AliasRegistry,
  Infos,
  Products,
  RawPartMapper,
} from "@pc-builder/shared/part";

describe("RawPartMapper", () => {
  const registry = AliasRegistry.getInstance();
  const learner = new AliasLearner();

  beforeEach(async () => {
    await registry.reset();
  });

  afterEach(async () => {
    await registry.reset();
  });

  it("maps basic info, CPU specs, performance, and cache with the legacy signature", async () => {
    const mapped = await RawPartMapper.map(
      {
        Name: "Core i5-12400",
        "Processor Number": "i5-12400",
        Socket: "LGA1700",
        "Total Cores": "6",
        "Base Frequency": "2500 MHz",
        "Max Turbo Frequency": "4.4 GHz",
        TDP: "65 W",
        Cache: "18 MB",
      },
      Products.CPU,
      "Intel"
    );

    expect(mapped).toEqual({
      part: "cpu",
      name: "Core i5-12400",
      code_name: "i5-12400",
      brand: "Intel",
      cpu_spec: { socket: "LGA1700", total_cores: 6 },
      cpu_performance: { base_frequency: 2.5, turbo_frequency: 4.4, tdp: 65 },
      cpu_core_config: [{ base_frequency: 2.5 }],
      processor_cache: { L3_cache: 18 },
      gpu_performance: { base_frequency: 2.5, tdp: 65 },
    });
  });

  it("falls back code_name to name and keeps an explicit brand over fallbackBrand", async () => {
    const mapped = await RawPartMapper.map(
      { Name: "Ryzen 5 7600", Manufacturer: "AMD" },
      Products.CPU,
      "Intel"
    );

    expect(mapped).toMatchObject({
      name: "Ryzen 5 7600",
      code_name: "Ryzen 5 7600",
      brand: "AMD",
    });
  });

  it.each([
    ["Intel Core i5-12400", "Intel"],
    ["AMD Ryzen 5 7600", "AMD"],
    ["NVIDIA GeForce RTX 4070", "NVIDIA"],
    ["ASUS ROG Strix", "ASUS"],
    ["MSI MPG B650", "MSI"],
    ["Gigabyte Aorus", "Gigabyte"],
    ["G.Skill Trident Z5", "G.Skill"],
    ["Kingston Fury", "Kingston"],
    ["Corsair Vengeance", "Corsair"],
    ["Lexar NM790", "Lexar"],
    ["Noctua NH-D15", undefined],
  ])("infers brand from %s as %s", async (name, expectedBrand) => {
    const mapped = await RawPartMapper.map({ Name: name }, Products.ACCESSORY);
    expect(mapped.brand).toBe(expectedBrand);
  });

  it("returns resolution traces and uses the provided learner", async () => {
    const result = await RawPartMapper.mapWithTrace(
      { Name: "Core i7-14700K", "Total Corez": "20" },
      Products.CPU,
      registry,
      learner
    );

    expect(result.mapped).toMatchObject({
      part: "cpu",
      name: "Core i7-14700K",
      code_name: "Core i7-14700K",
      cpu_spec: { total_cores: 20 },
    });
    expect(result.mappings.basic).toEqual([
      { rawKey: "Name", attribute: "product_name", matchType: "alias", matchScore: 90 },
    ]);
    expect(result.mappings.info).toEqual([
      {
        rawKey: "Total Corez",
        info: Infos.CPU_SPEC,
        attribute: "total_cores",
        matchType: "fuzzy",
        matchScore: 30,
      },
    ]);
  });

  it("parses hybrid CPU core configurations dynamically", async () => {
    const mapped = await RawPartMapper.map(
      {
        Name: "Intel Core i9-14900K",
        "# of Performance-cores": "8",
        "Performance-core Base Frequency": "3.2 GHz",
        "Performance-core Max Turbo Frequency": "5.6 GHz",
        "# of Efficient-cores": "12",
        "Efficient-core Base Frequency": "2.4 GHz",
        "Efficient-core Max Turbo Frequency": "4.2 GHz",
      },
      Products.CPU
    );

    expect(mapped.cpu_core_config).toEqual([
      {
        name: "Performance-core",
        count: 8,
        base_frequency: 3.2,
        turbo_frequency: 5.6,
      },
      {
        name: "Efficient-core",
        count: 12,
        base_frequency: 2.4,
        turbo_frequency: 4.2,
      },
    ]);
  });

  it("drops zero-count low power cores and overwrites efficient-core count due to substring overlap", async () => {
    const mapped = await RawPartMapper.map(
      {
        Name: "Intel Core Ultra 7",
        "# of Performance-cores": "6",
        "# of Efficient-cores": "8",
        "Low Power Efficient-core Count": "0",
      },
      Products.CPU
    );

    expect(mapped.cpu_core_config).toEqual([
      {
        name: "Performance-core",
        count: 6,
        base_frequency: undefined,
        turbo_frequency: undefined,
      },
    ]);
  });

  it("never maps the generic CPU Family key into gpu_spec.family", async () => {
    const withoutGraphics = await RawPartMapper.map(
      { Name: "Core i5-12400F", Family: "Core i5" },
      Products.CPU
    );
    expect(withoutGraphics.cpu_spec).toEqual({ family: "Core i5" });
    expect(withoutGraphics.gpu_spec).toBeUndefined();

    const withGraphics = await RawPartMapper.map(
      { Name: "Core i5-12400", Family: "Core i5", "Graphics Model": "Intel UHD Graphics 730" },
      Products.CPU
    );
    expect(withGraphics.cpu_spec).toEqual({ family: "Core i5" });
    expect(withGraphics.gpu_spec).toBeUndefined();
  });

  it("parses _self array fields and keeps entries parseUnionValue passes through unchanged", async () => {
    const mapped = await RawPartMapper.map(
      {
        Name: "GeForce RTX 4070",
        "Display Outputs": "unknown; 3x DisplayPort 1.4a, 1x HDMI 2.1a",
      },
      Products.GRAPHIC_CARD
    );

    expect(mapped.graphic_card_external_port).toEqual([
      { count: 1, name: "unknown" },
      { count: 3, type: "DisplayPort", name: "DisplayPort 1.4a" },
      { count: 1, type: "HDMI", name: "HDMI 2.1a Type A, Standard" },
    ]);
  });

  it("builds discrete cpu_memory rows with index-0 fallback and infers memory types", async () => {
    const fromSpeed = await RawPartMapper.map(
      {
        Name: "Core i5-12400",
        "Maximum Memory Speed": "5600 MHz | 3200 MHz | 1333 MHz | 667 MHz | 400 MHz",
        "Memory Channels": "2",
      },
      Products.CPU
    );
    expect(fromSpeed.cpu_memory).toEqual([
      { type: "DDR5", speed: 5600, channel_count: 2 },
      { type: "DDR4", speed: 3200, channel_count: 2 },
      { type: "DDR3", speed: 1333, channel_count: 2 },
      { type: "DDR2", speed: 667, channel_count: 2 },
      { type: "DDR1", speed: 400, channel_count: 2 },
    ]);

    const fromBandwidth = await RawPartMapper.map(
      {
        Name: "Legacy CPU",
        "Memory Bandwidth": "50 GB/s | 20 GB/s | 10 GB/s | 2 GB/s",
      },
      Products.CPU
    );
    expect(fromBandwidth.cpu_memory).toEqual([
      { type: "DDR4", bandwidth: 50 },
      { type: "DDR3", bandwidth: 20 },
      { type: "DDR2", bandwidth: 10 },
      { type: "DDR1", bandwidth: 2 },
    ]);

    const defaultFallback = await RawPartMapper.map(
      { Name: "Minimal CPU", "Memory Channels": "2" },
      Products.CPU
    );
    expect(defaultFallback.cpu_memory).toEqual([{ type: "DDR4", channel_count: 2 }]);
  });

  it("validates mapped output in mapAndValidate and returns structured results in safeMap", async () => {
    const validRaw = {
      Name: "Intel Core i5-12400",
      "Processor Number": "i5-12400",
      "Total Cores": "6",
    };

    const validated = await RawPartMapper.mapAndValidate(validRaw, Products.CPU);
    expect(validated).toEqual({
      part: "cpu",
      name: "Intel Core i5-12400",
      code_name: "i5-12400",
      brand: "Intel",
      cpu_spec: { total_cores: 6 },
    });

    await expect(RawPartMapper.mapAndValidate({}, Products.CPU)).rejects.toThrow();

    const ok = await RawPartMapper.safeMap(validRaw, Products.CPU);
    expect(ok.success).toBe(true);
    expect(ok.data).toEqual(validated);
    expect(ok.parsed).toEqual(validated);
    expect(ok.mappings.basic.length).toBeGreaterThan(0);

    const invalid = await RawPartMapper.safeMap({}, Products.CPU);
    expect(invalid.success).toBe(false);
    expect(invalid.error).toHaveProperty("name");
    expect(invalid.error).toHaveProperty("code_name");
    expect(invalid.parsed).toEqual({ part: "cpu" });

    const thrown = await RawPartMapper.safeMap(null as never, Products.CPU);
    expect(thrown.success).toBe(false);
    expect(typeof thrown.error).toBe("string");
  });
});

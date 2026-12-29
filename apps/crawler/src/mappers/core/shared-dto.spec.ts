import { BulkLearnSchema, CreateAliasSchema, UpdateAliasSchema } from "@pc-builder/shared/part";

describe("CreateAliasSchema", () => {
  it("applies default values for optional fields", () => {
    expect(
      CreateAliasSchema.parse({
        product: "cpu",
        attribute: "socket",
        alias: "CPU Socket",
      })
    ).toEqual({
      product: "cpu",
      info: "",
      attribute: "socket",
      alias: "CPU Socket",
      source: "manual",
      frequency: 1,
      confidence: 1.0,
    });
  });

  it("preserves explicit field values", () => {
    const input = {
      product: "cpu",
      info: "cpu_spec",
      attribute: "socket",
      alias: "CPU Socket",
      source: "learned" as const,
      frequency: 12,
      confidence: 0.85,
    };

    expect(CreateAliasSchema.parse(input)).toEqual(input);
  });

  it("rejects empty required strings with explicit messages", () => {
    const base = { product: "cpu", attribute: "socket", alias: "CPU Socket" };

    expect(CreateAliasSchema.safeParse({ ...base, product: "" }).error?.issues[0].message).toBe(
      "Product is required"
    );
    expect(CreateAliasSchema.safeParse({ ...base, attribute: "" }).error?.issues[0].message).toBe(
      "Attribute is required"
    );
    expect(CreateAliasSchema.safeParse({ ...base, alias: "" }).error?.issues[0].message).toBe(
      "Alias is required"
    );
  });

  it("rejects invalid source and non-integer frequency", () => {
    const base = { product: "cpu", attribute: "socket", alias: "CPU Socket" };

    expect(CreateAliasSchema.safeParse({ ...base, source: "imported" }).success).toBe(false);
    expect(CreateAliasSchema.safeParse({ ...base, frequency: 1.5 }).success).toBe(false);
    expect(CreateAliasSchema.safeParse({ ...base, confidence: "high" }).success).toBe(false);
  });

  it("allows unbounded frequency and confidence numbers", () => {
    const result = CreateAliasSchema.parse({
      product: "cpu",
      attribute: "socket",
      alias: "CPU Socket",
      frequency: 0,
      confidence: 2.5,
    });

    expect(result.frequency).toBe(0);
    expect(result.confidence).toBe(2.5);
  });
});

describe("UpdateAliasSchema", () => {
  it("keeps omitted fields undefined instead of inserting defaults", () => {
    expect(UpdateAliasSchema.parse({})).toEqual({});
    expect(UpdateAliasSchema.parse({ confidence: 0.9 })).toEqual({ confidence: 0.9 });
  });

  it("validates fields that are provided", () => {
    expect(UpdateAliasSchema.safeParse({ product: "" }).success).toBe(false);
    expect(UpdateAliasSchema.safeParse({ attribute: "" }).success).toBe(false);
    expect(UpdateAliasSchema.safeParse({ alias: "" }).success).toBe(false);
    expect(UpdateAliasSchema.safeParse({ source: "other" }).success).toBe(false);
    expect(UpdateAliasSchema.safeParse({ frequency: 2.5 }).success).toBe(false);
  });
});

describe("BulkLearnSchema", () => {
  it("defaults minCount to 5 and accepts arbitrary record values", () => {
    expect(
      BulkLearnSchema.parse({
        rawRecords: [{ Socket: "LGA1700", Cores: 16, Unlocked: true, Extra: null }],
        product: "cpu",
      })
    ).toEqual({
      rawRecords: [{ Socket: "LGA1700", Cores: 16, Unlocked: true, Extra: null }],
      product: "cpu",
      minCount: 5,
    });
  });

  it("accepts a positive integer minCount", () => {
    expect(
      BulkLearnSchema.parse({
        rawRecords: [{ Socket: "AM5" }],
        product: "cpu",
        minCount: 2,
      }).minCount
    ).toBe(2);
  });

  it("rejects empty rawRecords, empty product, and non-positive or fractional minCount", () => {
    const valid = { rawRecords: [{ Socket: "AM5" }], product: "cpu" };

    expect(BulkLearnSchema.safeParse({ ...valid, rawRecords: [] }).error?.issues[0].message).toBe(
      "At least one raw record is required"
    );
    expect(BulkLearnSchema.safeParse({ ...valid, product: "" }).error?.issues[0].message).toBe(
      "Product is required"
    );
    expect(BulkLearnSchema.safeParse({ ...valid, minCount: 0 }).success).toBe(false);
    expect(BulkLearnSchema.safeParse({ ...valid, minCount: -3 }).success).toBe(false);
    expect(BulkLearnSchema.safeParse({ ...valid, minCount: 2.5 }).success).toBe(false);
  });
});

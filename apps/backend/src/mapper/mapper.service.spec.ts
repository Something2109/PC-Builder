import { AliasRegistry, Products } from "@pc-builder/shared/part";

import { DbAliasLearner } from "../alias/db-alias-learner.service";
import { DbAliasRegistry } from "../alias/db-alias-registry.service";
import { MapperService } from "./mapper.service";

describe("MapperService", () => {
  const learner = {
    tryResolve: jest.fn().mockResolvedValue(undefined),
    learnFromData: jest.fn(),
  };
  const service = new MapperService(
    AliasRegistry.getInstance() as unknown as DbAliasRegistry,
    learner as unknown as DbAliasLearner
  );

  beforeEach(() => {
    learner.tryResolve.mockClear();
  });

  it("maps basic fields using the alias registry and brand heuristics", async () => {
    const mapped = await service.mapRawPart(
      { name: "Intel Core i5-12400F", mpn: "BX8071512400F" },
      Products.CPU
    );

    expect(mapped).toMatchObject({
      part: Products.CPU,
      name: "Intel Core i5-12400F",
      code_name: "BX8071512400F",
      brand: "Intel",
    });
  });

  it("uses fallbackBrand and falls back code_name to name when missing", async () => {
    const mapped = await service.mapRawPart({ name: "Custom CPU X1" }, Products.CPU, "Acme");

    expect(mapped).toMatchObject({
      part: Products.CPU,
      name: "Custom CPU X1",
      code_name: "Custom CPU X1",
      brand: "Acme",
    });
  });

  it("returns validated data and mappings from safeMapRawPart for valid input", async () => {
    const result = await service.safeMapRawPart(
      { name: "AMD Ryzen 5 5600X", mpn: "100-100000065BOX" },
      Products.CPU
    );

    expect(result.success).toBe(true);
    expect(result.data).toMatchObject({
      part: Products.CPU,
      name: "AMD Ryzen 5 5600X",
      code_name: "100-100000065BOX",
      brand: "AMD",
    });
    expect(result.mappings.basic.length).toBeGreaterThanOrEqual(2);
  });

  it("returns a validation failure from safeMapRawPart when required fields are missing", async () => {
    const result = await service.safeMapRawPart({}, Products.CPU);

    expect(result.success).toBe(false);
    expect(result.error).toHaveProperty("name");
    expect(result.error).toHaveProperty("code_name");
    expect(result.parsed).toEqual({ part: Products.CPU });
  });
});

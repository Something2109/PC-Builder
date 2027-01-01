import { Products, variantGroup } from "@pc-builder/shared/part";

import BrandModel from "./Brand.entity";

process.env.DATABASE_NAME ??= "test";
process.env.DATABASE_HOST ??= "localhost";
process.env.DATABASE_PORT ??= "3306";
process.env.DATABASE_USERNAME ??= "test";
process.env.DATABASE_PASSWORD ??= "test";

describe("variantGroup", () => {
  it("strips the ending part number for G.Skill RAM", () => {
    expect(
      variantGroup(
        Products.RAM,
        "G.Skill",
        "G.Skill Trident Z5 RGB 32GB (2x16GB) DDR5-6000 CL36 F5-6000J3636F16GX2-TZ5RK",
        "F5-6000J3636F16GX2-TZ5RK"
      )
    ).toBe("G.Skill Trident Z5 RGB 32GB (2x16GB) DDR5-6000 CL36");
  });

  it("groups variants differing only by part number regardless of suffix case", () => {
    expect(
      variantGroup(
        Products.RAM,
        " G.Skill ",
        "G.Skill  Ripjaws S5 32GB DDR5-6000 CL30  f5-6000j3040f16gx2-rs5k ",
        "F5-6000J3040F16GX2-RS5K"
      )
    ).toBe("G.Skill Ripjaws S5 32GB DDR5-6000 CL30");
  });

  it.each([
    ["non-RAM part", Products.CPU, "G.Skill", "G.Skill Model F5-6000", "F5-6000"],
    [
      "brand without partNumber rule",
      Products.RAM,
      "Corsair",
      "Corsair Vengeance 32GB CMK32GX5M2B5600C36",
      "CMK32GX5M2B5600C36",
    ],
    ["code_name with space", Products.RAM, "G.Skill", "G.Skill Trident Z5 F5 6000", "F5 6000"],
    ["code_name without digit", Products.RAM, "G.Skill", "G.Skill Trident Z5 RGB", "RGB"],
    [
      "name not ending with space + code_name",
      Products.RAM,
      "G.Skill",
      "G.Skill Trident Z5 F5-6000 RGB",
      "F5-6000",
    ],
    ["name glued to code_name without space", Products.RAM, "G.Skill", "G.SkillF5-6000", "F5-6000"],
    ["name equals code_name only", Products.RAM, "G.Skill", "F5-6000", "F5-6000"],
    ["missing code_name", Products.RAM, "G.Skill", "G.Skill Trident Z5", null],
    ["missing brand", Products.RAM, null, "G.Skill Trident Z5 F5-6000", "F5-6000"],
  ])("returns null for %s", (_label, part, brand, name, code) => {
    expect(variantGroup(part, brand, name, code)).toBeNull();
  });
});

describe("PartInformation.updateVariantGroupHook", () => {
  let PartInformation: any;

  beforeAll(() => {
    require("@/models/Connection");
    PartInformation = require("./PartInformation.entity").default;
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  const baseName = "G.Skill Trident Z5 RGB 32GB DDR5-6000 CL36";
  const code = "F5-6000J3636F16GX2-TZ5RK";

  it("computes variant_group for a new RAM record and adds it to options.fields", async () => {
    const instance = PartInformation.build({
      part: Products.RAM,
      brand: "G.Skill",
      name: `${baseName} ${code}`,
      code_name: code,
    });
    const options = { fields: ["part", "name", "code_name"] };

    await PartInformation.updateVariantGroupHook(instance, options);

    expect(instance.variant_group).toBe(baseName);
    expect(options.fields).toContain("variant_group");
  });

  it("uses the new _tempBrand instead of the stale brandRelation when brand changes", async () => {
    const instance = PartInformation.build(
      {
        part: Products.RAM,
        name: `${baseName} ${code}`,
        code_name: code,
        brandId: 1,
        variant_group: baseName,
      },
      { isNewRecord: false, raw: true }
    );
    instance.brandRelation = { name: "G.Skill" };
    instance.brand = "Corsair";
    const options = { fields: [] as string[] };

    await PartInformation.updateVariantGroupHook(instance, options);

    expect(instance.variant_group).toBeNull();
    expect(options.fields).toEqual(["variant_group"]);
  });

  it("recomputes when name, code_name, or part changes and pushes variant_group", async () => {
    const instance = PartInformation.build(
      {
        part: Products.RAM,
        name: `${baseName} ${code}`,
        code_name: code,
        brandId: 1,
        variant_group: baseName,
      },
      { isNewRecord: false, raw: true }
    );
    instance.brandRelation = { name: "G.Skill" };

    instance.name = "G.Skill Ripjaws S5 32GB DDR5-5600 CL28 F5-5600J2834F16GX2-RS5K";
    instance.code_name = "F5-5600J2834F16GX2-RS5K";
    const nameOpts = { fields: ["name", "code_name"] };
    await PartInformation.updateVariantGroupHook(instance, nameOpts);
    expect(instance.variant_group).toBe("G.Skill Ripjaws S5 32GB DDR5-5600 CL28");
    expect(nameOpts.fields).toContain("variant_group");

    instance.part = Products.ACCESSORY;
    const partOpts = { fields: ["part"] };
    await PartInformation.updateVariantGroupHook(instance, partOpts);
    expect(instance.variant_group).toBeNull();
    expect(partOpts.fields).toContain("variant_group");
  });

  it("loads the brand when brandRelation is absent on a RAM change", async () => {
    const findByPk = jest
      .spyOn(BrandModel, "findByPk")
      .mockResolvedValue({ name: "G.Skill" } as BrandModel);
    const instance = PartInformation.build(
      {
        part: Products.RAM,
        name: `${baseName} ${code}`,
        code_name: code,
        brandId: 7,
      },
      { isNewRecord: false, raw: true }
    );
    instance.changed("name", true);
    const transaction = { id: "tx" } as any;
    const options = { fields: ["name"], transaction };

    await PartInformation.updateVariantGroupHook(instance, options);

    expect(findByPk).toHaveBeenCalledWith(7, { attributes: ["name"], transaction });
    expect(instance.variant_group).toBe(baseName);
    expect(options.fields).toContain("variant_group");
  });

  it("skips work when name, code_name, brand, and part are unchanged", async () => {
    const findByPk = jest.spyOn(BrandModel, "findByPk");
    const instance = PartInformation.build(
      {
        part: Products.RAM,
        name: `${baseName} ${code}`,
        code_name: code,
        brandId: 7,
        variant_group: baseName,
      },
      { isNewRecord: false, raw: true }
    );
    instance.image_url = "https://example.com/ram.png";
    const options = { fields: ["image_url"] };

    await PartInformation.updateVariantGroupHook(instance, options);

    expect(findByPk).not.toHaveBeenCalled();
    expect(instance.variant_group).toBe(baseName);
    expect(options.fields).toEqual(["image_url"]);
  });
});

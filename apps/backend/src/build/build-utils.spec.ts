import Build from "@pc-builder/shared/build";
import CasePSURule from "@pc-builder/shared/build/rule/CasePSURule";
import M2SlotRule from "@pc-builder/shared/build/rule/M2SlotRule";
import PCIeRule from "@pc-builder/shared/build/rule/PCIeRule";
import RAMRule from "@pc-builder/shared/build/rule/RAMRule";
import { BuildPartSchema, MultipleProducts, missingSpecs } from "@pc-builder/shared/build/utils";
import { Information, Infos, Products } from "@pc-builder/shared/part";

/* eslint-disable @typescript-eslint/no-explicit-any */
const asAny = (value: unknown) => value as any;

describe("Build utils", () => {
  describe("BuildPartSchema", () => {
    it("accepts an empty build and valid single or multiple part ids", () => {
      expect(BuildPartSchema.parse({})).toEqual({});

      const build = {
        [Products.CPU]: "cpu-1",
        [Products.MAIN]: "mb-1",
        [Products.PSU]: "psu-1",
        [Products.CASE]: "case-1",
        [Products.COOLER]: "cooler-1",
        [Products.RAM]: ["ram-1", "ram-2"],
        [Products.SSD]: ["ssd-1"],
        [Products.GRAPHIC_CARD]: ["gpu-1"],
      };
      expect(BuildPartSchema.parse(build)).toEqual(build);
    });

    it("rejects gpu and mismatched single/array shapes", () => {
      expect(BuildPartSchema.safeParse({ [Products.GPU]: "gpu-1" }).success).toBe(false);
      expect(BuildPartSchema.safeParse({ [Products.CPU]: ["cpu-1"] }).success).toBe(false);
      expect(BuildPartSchema.safeParse({ [Products.RAM]: "ram-1" }).success).toBe(false);
      expect(BuildPartSchema.safeParse({ [Products.SSD]: [123] }).success).toBe(false);
      expect(BuildPartSchema.safeParse({ [Products.MAIN]: 42 }).success).toBe(false);
    });
  });

  describe("MultipleProducts", () => {
    it("contains only the array-typed products from BuildPartSchema", () => {
      expect([...MultipleProducts].sort()).toEqual(
        [
          Products.ACCESSORY,
          Products.FAN,
          Products.GRAPHIC_CARD,
          Products.HDD,
          Products.RAM,
          Products.SSD,
        ].sort()
      );
    });
  });

  describe("missingSpecs", () => {
    const attributes = {
      cpu_socket: [Products.CPU, Infos.CPU_SPEC, "socket"],
      mainboard_socket: [Products.MAIN, Infos.MAIN_SPEC, "socket"],
      graphic_card_length: [Products.GRAPHIC_CARD, Infos.GRAPHIC_CARD_SPEC, "length"],
      rams: [Products.RAM, Infos.RAM_SPEC],
    } as const;

    it("reports undefined, null, empty string, and empty array on single attributes", () => {
      expect(
        missingSpecs(attributes, asAny({ cpu_socket: undefined, mainboard_socket: null }), [
          "cpu_socket",
          "mainboard_socket",
        ])
      ).toEqual([
        {
          code: "SPEC_MISSING",
          params: { product: Products.CPU, info: Infos.CPU_SPEC, attribute: "socket" },
          targets: [{ attribute: "cpu_socket" }],
        },
        {
          code: "SPEC_MISSING",
          params: { product: Products.MAIN, info: Infos.MAIN_SPEC, attribute: "socket" },
          targets: [{ attribute: "mainboard_socket" }],
        },
      ]);

      expect(
        missingSpecs(attributes, asAny({ cpu_socket: "", mainboard_socket: [] }), [
          "cpu_socket",
          "mainboard_socket",
        ])
      ).toEqual([
        {
          code: "SPEC_MISSING",
          params: { product: Products.CPU, info: Infos.CPU_SPEC, attribute: "socket" },
          targets: [{ attribute: "cpu_socket" }],
        },
        {
          code: "SPEC_MISSING",
          params: { product: Products.MAIN, info: Infos.MAIN_SPEC, attribute: "socket" },
          targets: [{ attribute: "mainboard_socket" }],
        },
      ]);
    });

    it("does not treat 0 or false as missing values", () => {
      expect(
        missingSpecs(
          attributes,
          asAny({ cpu_socket: 0, mainboard_socket: false, graphic_card_length: [300, 0] }),
          ["cpu_socket", "mainboard_socket", "graphic_card_length"]
        )
      ).toEqual([]);
    });

    it("checks only the requested keys", () => {
      expect(
        missingSpecs(attributes, asAny({ cpu_socket: undefined, mainboard_socket: "AM5" }), [
          "mainboard_socket",
        ])
      ).toEqual([]);
    });

    it("reports each empty item by index for a non-empty array of a multiple product", () => {
      expect(
        missingSpecs(attributes, asAny({ graphic_card_length: [300, undefined, "", null, 320] }), [
          "graphic_card_length",
        ])
      ).toEqual(
        [1, 2, 3].map((index) => ({
          code: "SPEC_MISSING",
          params: {
            product: Products.GRAPHIC_CARD,
            info: Infos.GRAPHIC_CARD_SPEC,
            attribute: "length",
          },
          targets: [{ attribute: "graphic_card_length", index }],
        }))
      );
    });

    it("reports a single unindexed issue when a multiple product value is missing or empty", () => {
      expect(
        missingSpecs(attributes, asAny({ graphic_card_length: [] }), ["graphic_card_length"])
      ).toEqual([
        {
          code: "SPEC_MISSING",
          params: {
            product: Products.GRAPHIC_CARD,
            info: Infos.GRAPHIC_CARD_SPEC,
            attribute: "length",
          },
          targets: [{ attribute: "graphic_card_length" }],
        },
      ]);

      expect(
        missingSpecs(attributes, asAny({ graphic_card_length: undefined }), ["graphic_card_length"])
      ).toEqual([
        {
          code: "SPEC_MISSING",
          params: {
            product: Products.GRAPHIC_CARD,
            info: Infos.GRAPHIC_CARD_SPEC,
            attribute: "length",
          },
          targets: [{ attribute: "graphic_card_length" }],
        },
      ]);
    });

    it("leaves params.attribute undefined for full-info tuples without an attribute name", () => {
      expect(missingSpecs(attributes, asAny({ rams: [undefined, { kit: 2 }] }), ["rams"])).toEqual([
        {
          code: "SPEC_MISSING",
          params: { product: Products.RAM, info: Infos.RAM_SPEC, attribute: undefined },
          targets: [{ attribute: "rams", index: 0 }],
        },
      ]);
    });
  });
});

describe("Build metadata mappings", () => {
  describe("Build.Product.Rule", () => {
    it("omits products not referenced by any attribute rule", () => {
      for (const product of [
        Products.GPU,
        Products.HDD,
        Products.FAN,
        Products.PUMP,
        Products.RADIATOR,
        Products.ACCESSORY,
      ]) {
        expect(Build.Product.Rule[product]).toBeUndefined();
        expect(Build.Product.RelevantFilterAttributes[product]).toBeUndefined();
      }
    });

    it("pushes a rule once per attribute entry it defines for a product", () => {
      expect(Build.Product.Rule[Products.PSU]?.filter((rule) => rule === CasePSURule)).toHaveLength(
        2
      );
      expect(Build.Product.Rule[Products.MAIN]?.filter((rule) => rule === RAMRule)).toHaveLength(3);
    });
  });

  describe("Build.Product.ValidateAttributes", () => {
    it("clones ProductCompatibleRule attribute arrays rather than sharing references", () => {
      expect(Build.Product.ValidateAttributes[Products.CPU]?.[Infos.GPU_SPEC]).toEqual(["family"]);
      expect(Build.Product.ValidateAttributes[Products.CPU]?.[Infos.GPU_SPEC]).not.toBe(
        Build.Rule.Product.attributes?.[Products.CPU]?.[Infos.GPU_SPEC]
      );
    });

    it("expands full-info tuples to every key of that info schema", () => {
      expect(Build.Product.ValidateAttributes[Products.RAM]?.[Infos.RAM_SPEC]).toEqual(
        Information.Info.shape[Infos.RAM_SPEC].keyof().options
      );
      expect(Build.Product.ValidateAttributes[Products.MAIN]?.[Infos.MAIN_STORAGE]).toEqual(
        Information.Info.shape[Infos.MAIN_STORAGE].keyof().options
      );
      expect(Build.Product.ValidateAttributes[Products.SSD]?.[Infos.SSD_SPEC]).toEqual(
        Information.Info.shape[Infos.SSD_SPEC].keyof().options
      );
      expect(Build.Product.ValidateAttributes[Products.MAIN]?.[Infos.MAIN_PCIE]).toEqual(
        Information.Info.shape[Infos.MAIN_PCIE].keyof().options
      );
    });

    it("deduplicates attributes across rules sharing the same product and info", () => {
      const mainSpecAttrs = Build.Product.ValidateAttributes[Products.MAIN]?.[Infos.MAIN_SPEC];
      expect(mainSpecAttrs).toBeDefined();
      expect(mainSpecAttrs?.length).toBe(new Set(mainSpecAttrs).size);
      expect([...(mainSpecAttrs ?? [])].sort()).toEqual(
        ["form_factor", "ram_form_factor", "ram_interface", "ram_slot", "socket"].sort()
      );
    });

    it("includes every rule's referenced attributes", () => {
      for (const rule of Build.Rule.Attribute) {
        for (const [product, info, attr] of Object.values(rule.attributes)) {
          const collected = Build.Product.ValidateAttributes[product]?.[info];
          expect(collected).toBeDefined();
          if (attr) {
            expect(collected).toContain(attr);
          } else {
            expect(collected).toEqual(
              expect.arrayContaining(Information.Info.shape[info].keyof().options)
            );
          }
        }
      }
      expect(Build.Product.Rule[Products.MAIN]).toEqual(
        expect.arrayContaining([M2SlotRule, PCIeRule])
      );
    });
  });

  describe("Build.Product.RelevantFilterAttributes", () => {
    it("excludes a single product's own attributes but includes related products", () => {
      const mainFilters = Build.Product.RelevantFilterAttributes[Products.MAIN];
      expect(mainFilters?.[Products.MAIN]).toBeUndefined();
      expect(mainFilters?.[Products.CPU]?.[Infos.CPU_SPEC]).toEqual(["socket"]);
      expect(mainFilters?.[Products.CASE]?.[Infos.CASE_MAIN]).toEqual(["form_factor"]);
      expect(mainFilters?.[Products.RAM]?.[Infos.RAM_SPEC]).toEqual(
        Information.Info.shape[Infos.RAM_SPEC].keyof().options
      );

      const cpuFilters = Build.Product.RelevantFilterAttributes[Products.CPU];
      expect(cpuFilters?.[Products.CPU]).toBeUndefined();
      expect(cpuFilters?.[Products.MAIN]?.[Infos.MAIN_SPEC]).toEqual(["socket"]);
      expect(cpuFilters?.[Products.PSU]?.[Infos.PSU_SPEC]).toEqual(["wattage"]);
      expect(cpuFilters?.[Products.GRAPHIC_CARD]?.[Infos.GPU_PERF]).toEqual(["tdp"]);
    });

    it("keeps a multiple product's own attributes when filtering for additional parts", () => {
      const gpuFilters = Build.Product.RelevantFilterAttributes[Products.GRAPHIC_CARD];
      expect(gpuFilters?.[Products.GRAPHIC_CARD]?.[Infos.GRAPHIC_CARD_SPEC]).toEqual(
        expect.arrayContaining(["length", "pcie", "minimum_psu"])
      );
      expect(gpuFilters?.[Products.GRAPHIC_CARD]?.[Infos.GPU_PERF]).toEqual(["tdp"]);

      const ramFilters = Build.Product.RelevantFilterAttributes[Products.RAM];
      expect(ramFilters?.[Products.MAIN]?.[Infos.MAIN_SPEC]).toEqual([
        "ram_interface",
        "ram_form_factor",
        "ram_slot",
      ]);
    });
  });
});

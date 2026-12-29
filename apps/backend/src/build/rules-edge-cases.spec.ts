import { IssueDraft } from "@pc-builder/shared/build/issue";
import CaseCoolerRule from "@pc-builder/shared/build/rule/CaseCoolerRule";
import CaseGraphicCardRule from "@pc-builder/shared/build/rule/CaseGraphicCardRule";
import CaseMainboardRule from "@pc-builder/shared/build/rule/CaseMainboardRule";
import CasePSURule from "@pc-builder/shared/build/rule/CasePSURule";
import CaseRadiatorRule from "@pc-builder/shared/build/rule/CaseRadiatorRule";
import M2SlotRule from "@pc-builder/shared/build/rule/M2SlotRule";
import PCIeRule from "@pc-builder/shared/build/rule/PCIeRule";
import PSUGraphicCardRule from "@pc-builder/shared/build/rule/PSUGraphicCardRule";
import PSUPowerRule from "@pc-builder/shared/build/rule/PSUPowerRule";
import RAMRule from "@pc-builder/shared/build/rule/RAMRule";
import ProductCompatibleRule from "@pc-builder/shared/build/rule/product/ProductCompatibleRule";
import CPUMainboardSocketRule from "@pc-builder/shared/build/rule/socket/CPUMainboardSocketRule";
import MainboardAIOSocketRule from "@pc-builder/shared/build/rule/socket/MainboardAIOSocketRule";
import MainboardCPUBlockSocketRule from "@pc-builder/shared/build/rule/socket/MainboardCPUBlockSocketRule";
import MainboardCoolerSocketRule from "@pc-builder/shared/build/rule/socket/MainboardCoolerSocketRule";
import createMainboardSocketRule from "@pc-builder/shared/build/rule/socket/createMainboardSocketRule";
import { Infos, Products } from "@pc-builder/shared/part";

/* eslint-disable @typescript-eslint/no-explicit-any */
const asAny = (value: unknown) => value as any;
const codes = (drafts: IssueDraft[]) => drafts.map((draft) => draft.code);

describe("Build rule edge cases", () => {
  describe("ProductCompatibleRule", () => {
    const complete = {
      cpu: { id: "cpu", [Infos.GPU_SPEC]: { family: "AMD Radeon" } },
      mainboard: { id: "mb" },
      ram: [{ id: "ram" }],
      ssd: [{ id: "ssd" }],
      psu: { id: "psu" },
      case: { id: "case" },
      cooler: { id: "cooler" },
    };

    it("reports all missing parts on an empty build without requiring a graphic card", () => {
      expect(ProductCompatibleRule.validate(asAny({}))).toEqual([
        {
          code: "PART_REQUIRED",
          params: { product: Products.CPU },
          targets: [{ product: Products.CPU }],
        },
        {
          code: "PART_REQUIRED",
          params: { product: Products.MAIN },
          targets: [{ product: Products.MAIN }],
        },
        {
          code: "PART_REQUIRED",
          params: { product: Products.RAM },
          targets: [{ product: Products.RAM }],
        },
        {
          code: "PART_REQUIRED",
          params: { product: Products.PSU },
          targets: [{ product: Products.PSU }],
        },
        {
          code: "PART_REQUIRED",
          params: { product: Products.CASE },
          targets: [{ product: Products.CASE }],
        },
        {
          code: "STORAGE_REQUIRED",
          params: {},
          targets: [{ product: Products.SSD }, { product: Products.HDD }],
        },
        {
          code: "COOLER_REQUIRED",
          params: {},
          targets: [
            { product: Products.COOLER },
            { product: Products.AIO },
            { product: Products.CPU_BLOCK },
          ],
        },
      ]);
    });

    it("accepts an HDD alone or both SSD and HDD, and rejects empty storage arrays", () => {
      expect(
        ProductCompatibleRule.validate(asAny({ ...complete, ssd: [], hdd: [{ id: "hdd" }] }))
      ).toEqual([]);
      expect(ProductCompatibleRule.validate(asAny({ ...complete, hdd: [{ id: "hdd" }] }))).toEqual(
        []
      );
      expect(
        codes(ProductCompatibleRule.validate(asAny({ ...complete, ssd: [], hdd: [] })))
      ).toEqual(["STORAGE_REQUIRED"]);
    });

    it("requires a graphic card when graphic_card is an empty array and CPU has no iGPU", () => {
      expect(
        ProductCompatibleRule.validate(asAny({ ...complete, cpu: { id: "cpu" }, graphic_card: [] }))
      ).toEqual([
        {
          code: "GRAPHIC_CARD_REQUIRED",
          params: {},
          targets: [{ product: Products.GRAPHIC_CARD }, { product: Products.CPU }],
        },
      ]);
    });

    it("accepts an AIO alone and a complete custom loop", () => {
      expect(
        ProductCompatibleRule.validate(
          asAny({ ...complete, cooler: undefined, aio: { id: "aio" } })
        )
      ).toEqual([]);
      expect(
        ProductCompatibleRule.validate(
          asAny({
            ...complete,
            cooler: undefined,
            cpu_block: { id: "block" },
            radiator: { id: "rad" },
            pump: { id: "pump" },
          })
        )
      ).toEqual([]);
    });

    it("reports COOLER_MULTIPLE once when all three cooling solutions are present", () => {
      expect(
        ProductCompatibleRule.validate(
          asAny({
            ...complete,
            aio: { id: "aio" },
            cpu_block: { id: "block" },
            radiator: { id: "rad" },
            pump: { id: "pump" },
          })
        )
      ).toEqual([
        {
          code: "COOLER_MULTIPLE",
          params: {},
          targets: [
            { product: Products.COOLER },
            { product: Products.AIO },
            { product: Products.CPU_BLOCK },
          ],
        },
      ]);
    });

    it("reports both COOLER_MULTIPLE and missing custom loop parts when mixing cooler and CPU block", () => {
      const issues = ProductCompatibleRule.validate(
        asAny({ ...complete, cpu_block: { id: "block" } })
      );
      expect(issues.map((item) => [item.code, item.params])).toEqual([
        ["COOLER_MULTIPLE", {}],
        ["CUSTOM_LOOP_PART_REQUIRED", { product: Products.RADIATOR }],
        ["CUSTOM_LOOP_PART_REQUIRED", { product: Products.PUMP }],
      ]);
    });

    it("reports COOLER_REQUIRED and missing loop parts when only a radiator or pump is selected", () => {
      expect(
        ProductCompatibleRule.validate(
          asAny({ ...complete, cooler: undefined, radiator: { id: "rad" } })
        ).map((item) => [item.code, item.params])
      ).toEqual([
        ["COOLER_REQUIRED", {}],
        ["CUSTOM_LOOP_PART_REQUIRED", { product: Products.PUMP }],
        ["CUSTOM_LOOP_PART_REQUIRED", { product: Products.CPU_BLOCK }],
      ]);

      expect(
        ProductCompatibleRule.validate(
          asAny({ ...complete, cooler: undefined, pump: { id: "pump" } })
        ).map((item) => [item.code, item.params])
      ).toEqual([
        ["COOLER_REQUIRED", {}],
        ["CUSTOM_LOOP_PART_REQUIRED", { product: Products.RADIATOR }],
        ["CUSTOM_LOOP_PART_REQUIRED", { product: Products.CPU_BLOCK }],
      ]);

      expect(
        ProductCompatibleRule.validate(
          asAny({
            ...complete,
            cooler: undefined,
            radiator: { id: "rad" },
            pump: { id: "pump" },
          })
        ).map((item) => [item.code, item.params])
      ).toEqual([
        ["COOLER_REQUIRED", {}],
        ["CUSTOM_LOOP_PART_REQUIRED", { product: Products.CPU_BLOCK }],
      ]);
    });
  });

  describe("CPUMainboardSocketRule", () => {
    it("trims whitespace around comma-separated sockets in validate and filter", () => {
      expect(
        CPUMainboardSocketRule.validate(
          asAny({ cpu_socket: "LGA775 ,  PGA478", mainboard_socket: "PGA478" })
        )
      ).toEqual([]);
      expect(CPUMainboardSocketRule.filter(asAny({ cpu_socket: "LGA775 ,  PGA478" }))).toEqual({
        mainboard_socket: ["LGA775", "PGA478"],
      });
    });

    it("preserves the original multi-socket string in CPU_SOCKET_MISMATCH params", () => {
      expect(
        CPUMainboardSocketRule.validate(
          asAny({ cpu_socket: "LGA775, PGA478", mainboard_socket: "AM5" })
        )
      ).toEqual([
        {
          code: "CPU_SOCKET_MISMATCH",
          params: { cpuSocket: "LGA775, PGA478", mainboardSocket: "AM5" },
          targets: [{ attribute: "cpu_socket" }, { attribute: "mainboard_socket" }],
        },
      ]);
    });

    it("reports missing cpu_socket, empty string sockets, or both missing", () => {
      expect(CPUMainboardSocketRule.validate(asAny({ mainboard_socket: "AM5" }))).toEqual([
        {
          code: "SPEC_MISSING",
          params: { product: Products.CPU, info: Infos.CPU_SPEC, attribute: "socket" },
          targets: [{ attribute: "cpu_socket" }],
        },
      ]);
      expect(
        codes(CPUMainboardSocketRule.validate(asAny({ cpu_socket: "", mainboard_socket: "" })))
      ).toEqual(["SPEC_MISSING", "SPEC_MISSING"]);
    });

    it("filters CPUs by mainboard socket, handles both values, and handles empty builds", () => {
      expect(CPUMainboardSocketRule.filter(asAny({ mainboard_socket: "AM5" }))).toEqual({
        cpu_socket: ["AM5"],
      });
      expect(
        CPUMainboardSocketRule.filter(asAny({ cpu_socket: "LGA1700", mainboard_socket: "AM5" }))
      ).toEqual({
        mainboard_socket: ["LGA1700"],
        cpu_socket: ["AM5"],
      });
      expect(CPUMainboardSocketRule.filter(asAny({}))).toEqual({});
    });
  });

  describe("createMainboardSocketRule and its instances", () => {
    describe.each([
      ["MainboardCoolerSocketRule", MainboardCoolerSocketRule, "cooler_socket", Products.COOLER],
      ["MainboardAIOSocketRule", MainboardAIOSocketRule, "aio_socket", Products.AIO],
      [
        "MainboardCPUBlockSocketRule",
        MainboardCPUBlockSocketRule,
        "cpu_block_socket",
        Products.CPU_BLOCK,
      ],
    ])("%s", (_, rule: any, key, product) => {
      it("passes when the mainboard socket is supported", () => {
        expect(rule.validate({ mainboard_socket: "AM5", [key]: ["LGA1700", "AM5"] })).toEqual([]);
      });

      it("reports missing mainboard_socket or both missing", () => {
        expect(rule.validate({ [key]: ["AM5"] })).toEqual([
          {
            code: "SPEC_MISSING",
            params: { product: Products.MAIN, info: Infos.MAIN_SPEC, attribute: "socket" },
            targets: [{ attribute: "mainboard_socket" }],
          },
        ]);
        expect(codes(rule.validate({ [key]: [] }))).toEqual(["SPEC_MISSING", "SPEC_MISSING"]);
      });

      it("treats a non-empty array of only undefined values as unsupported rather than missing", () => {
        expect(rule.validate({ mainboard_socket: "AM5", [key]: [undefined] })).toEqual([
          {
            code: "COOLER_SOCKET_UNSUPPORTED",
            params: { product, mainboardSocket: "AM5" },
            targets: [{ attribute: "mainboard_socket" }, { attribute: key }],
          },
        ]);
      });

      it("filters both directions and strips undefined sockets", () => {
        expect(rule.filter({ mainboard_socket: "AM5" })).toEqual({ [key]: ["AM5"] });
        expect(rule.filter({ [key]: ["AM5", undefined, "LGA1700"] })).toEqual({
          mainboard_socket: ["AM5", "LGA1700"],
        });
        expect(rule.filter({ [key]: [undefined] })).toEqual({ mainboard_socket: [] });
        expect(rule.filter({ [key]: [] })).toEqual({});
        expect(rule.filter({})).toEqual({});
      });
    });

    it("creates a rule with the provided name, key, and product", () => {
      const customRule = createMainboardSocketRule(
        "Custom Socket Rule",
        "custom_socket",
        Products.COOLER
      );
      expect(customRule.name).toBe("Custom Socket Rule");
      expect(customRule.attributes).toEqual({
        mainboard_socket: [Products.MAIN, Infos.MAIN_SPEC, "socket"],
        custom_socket: [Products.COOLER, Infos.CPU_BLOCK_SOCKET, "socket"],
      });
      expect(
        customRule.validate(asAny({ mainboard_socket: "AM4", custom_socket: ["AM4"] }))
      ).toEqual([]);
      expect(customRule.filter(asAny({ mainboard_socket: "AM4" }))).toEqual({
        custom_socket: ["AM4"],
      });
    });
  });

  describe("CaseCoolerRule", () => {
    it("filters both sides when both values are given and returns empty object when empty", () => {
      expect(
        CaseCoolerRule.filter(asAny({ cooler_height: 155, case_max_cooler_height: 165 }))
      ).toEqual({
        case_max_cooler_height: [155, Number.MAX_SAFE_INTEGER],
        cooler_height: [0, 165],
      });
      expect(CaseCoolerRule.filter(asAny({}))).toEqual({});
    });

    it("treats 0 as falsy in guard checks while missingSpecs treats 0 as present", () => {
      expect(
        CaseCoolerRule.validate(asAny({ cooler_height: 0, case_max_cooler_height: 160 }))
      ).toEqual([]);
      expect(
        codes(
          CaseCoolerRule.validate(asAny({ cooler_height: 0, case_max_cooler_height: undefined }))
        )
      ).toEqual(["SPEC_MISSING"]);
      expect(CaseCoolerRule.filter(asAny({ cooler_height: 0, case_max_cooler_height: 0 }))).toEqual(
        {}
      );
    });
  });

  describe("CaseGraphicCardRule", () => {
    it("passes cards up to the case limit and reports each card exceeding it", () => {
      expect(
        CaseGraphicCardRule.validate(
          asAny({ graphic_card_length: [280, 330], case_max_graphic_card_length: 330 })
        )
      ).toEqual([]);
      expect(
        CaseGraphicCardRule.validate(
          asAny({ graphic_card_length: [340, 300, 355], case_max_graphic_card_length: 330 })
        )
      ).toEqual([
        {
          code: "GRAPHIC_CARD_TOO_LONG",
          params: { length: 340, maxLength: 330 },
          targets: [
            { attribute: "graphic_card_length", index: 0 },
            { attribute: "case_max_graphic_card_length" },
          ],
        },
        {
          code: "GRAPHIC_CARD_TOO_LONG",
          params: { length: 355, maxLength: 330 },
          targets: [
            { attribute: "graphic_card_length", index: 2 },
            { attribute: "case_max_graphic_card_length" },
          ],
        },
      ]);
    });

    it("handles empty arrays and missing case length", () => {
      expect(CaseGraphicCardRule.validate(asAny({ graphic_card_length: [] }))).toEqual([
        {
          code: "SPEC_MISSING",
          params: {
            product: Products.GRAPHIC_CARD,
            info: Infos.GRAPHIC_CARD_SPEC,
            attribute: "length",
          },
          targets: [{ attribute: "graphic_card_length" }],
        },
        {
          code: "SPEC_MISSING",
          params: {
            product: Products.CASE,
            info: Infos.CASE_SPEC,
            attribute: "max_graphic_card_length",
          },
          targets: [{ attribute: "case_max_graphic_card_length" }],
        },
      ]);
      expect(
        codes(
          CaseGraphicCardRule.validate(
            asAny({ graphic_card_length: [], case_max_graphic_card_length: 330 })
          )
        )
      ).toEqual(["SPEC_MISSING"]);
      expect(
        codes(CaseGraphicCardRule.validate(asAny({ graphic_card_length: [undefined, 350] })))
      ).toEqual(["SPEC_MISSING", "SPEC_MISSING"]);
      expect(CaseGraphicCardRule.filter(asAny({}))).toEqual({});
      expect(CaseGraphicCardRule.filter(asAny({ case_max_graphic_card_length: 0 }))).toEqual({});
    });
  });

  describe("CaseMainboardRule", () => {
    it("passes supported form factors and reports mismatch with exact targets", () => {
      expect(
        CaseMainboardRule.validate(
          asAny({ mainboard_form_factor: "ATX", case_main_support: ["ATX", "microATX"] })
        )
      ).toEqual([]);
      expect(
        CaseMainboardRule.validate(
          asAny({ mainboard_form_factor: "EATX", case_main_support: ["ATX", "microATX"] })
        )
      ).toEqual([
        {
          code: "CASE_MAINBOARD_FORM_FACTOR_UNSUPPORTED",
          params: { formFactor: "EATX" },
          targets: [{ attribute: "mainboard_form_factor" }, { attribute: "case_main_support" }],
        },
      ]);
    });

    it("reports missing specs and handles non-empty arrays containing only undefined", () => {
      expect(codes(CaseMainboardRule.validate(asAny({ mainboard_form_factor: "ATX" })))).toEqual([
        "SPEC_MISSING",
      ]);
      expect(
        codes(
          CaseMainboardRule.validate(asAny({ mainboard_form_factor: "ATX", case_main_support: [] }))
        )
      ).toEqual(["SPEC_MISSING"]);
      expect(codes(CaseMainboardRule.validate(asAny({ case_main_support: ["ATX"] })))).toEqual([
        "SPEC_MISSING",
      ]);
      expect(codes(CaseMainboardRule.validate(asAny({})))).toEqual([
        "SPEC_MISSING",
        "SPEC_MISSING",
      ]);
      expect(
        codes(
          CaseMainboardRule.validate(
            asAny({ mainboard_form_factor: "ATX", case_main_support: [undefined] })
          )
        )
      ).toEqual(["CASE_MAINBOARD_FORM_FACTOR_UNSUPPORTED"]);
    });

    it("filters both directions and strips undefined entries", () => {
      expect(CaseMainboardRule.filter(asAny({ mainboard_form_factor: "ATX" }))).toEqual({
        case_main_support: ["ATX"],
      });
      expect(
        CaseMainboardRule.filter(asAny({ case_main_support: ["ATX", undefined, "Mini-ITX"] }))
      ).toEqual({ mainboard_form_factor: ["ATX", "Mini-ITX"] });
      expect(CaseMainboardRule.filter(asAny({ case_main_support: [undefined] }))).toEqual({
        mainboard_form_factor: [],
      });
      expect(CaseMainboardRule.filter(asAny({}))).toEqual({});
    });
  });

  describe("CasePSURule", () => {
    it("allows a PSU whose length equals the case maximum", () => {
      expect(
        CasePSURule.validate(
          asAny({
            psu_form_factor: "SFX",
            case_psu_support: ["SFX"],
            psu_length: 160,
            case_psu_length: 160,
          })
        )
      ).toEqual([]);
    });

    it("reports both unsupported form factor and excessive length with exact targets", () => {
      expect(
        CasePSURule.validate(
          asAny({
            psu_form_factor: "ATX PS/2",
            case_psu_support: ["SFX"],
            psu_length: 200,
            case_psu_length: 160,
          })
        )
      ).toEqual([
        {
          code: "CASE_PSU_FORM_FACTOR_UNSUPPORTED",
          params: { formFactor: "ATX PS/2" },
          targets: [{ attribute: "psu_form_factor" }, { attribute: "case_psu_support" }],
        },
        {
          code: "PSU_TOO_LONG",
          params: { length: 200, maxLength: 160 },
          targets: [{ attribute: "psu_length" }, { attribute: "case_psu_length" }],
        },
      ]);
    });

    it("reports each missing spec across form factor and length", () => {
      expect(codes(CasePSURule.validate(asAny({})))).toEqual([
        "SPEC_MISSING",
        "SPEC_MISSING",
        "SPEC_MISSING",
        "SPEC_MISSING",
      ]);
      expect(
        codes(
          CasePSURule.validate(
            asAny({
              case_psu_support: ["ATX PS/2"],
              psu_length: 150,
            })
          )
        )
      ).toEqual(["SPEC_MISSING", "SPEC_MISSING"]);
    });

    it("filters all four attributes (using Number.MAX_VALUE for max PSU length)", () => {
      expect(
        CasePSURule.filter(
          asAny({
            psu_form_factor: "ATX PS/2",
            psu_length: 150,
            case_psu_support: ["ATX PS/2", undefined, "SFX"],
            case_psu_length: 200,
          })
        )
      ).toEqual({
        case_psu_length: [150, Number.MAX_VALUE],
        case_psu_support: ["ATX PS/2"],
        psu_form_factor: ["ATX PS/2", "SFX"],
        psu_length: [0, 200],
      });
      expect(CasePSURule.filter(asAny({}))).toEqual({});
    });
  });

  describe("CaseRadiatorRule", () => {
    it("returns exact mismatch issue shape and handles missing/empty values", () => {
      expect(
        CaseRadiatorRule.validate(asAny({ aio_radiator: "420", case_radiator_support: ["360"] }))
      ).toEqual([
        {
          code: "CASE_RADIATOR_UNSUPPORTED",
          params: { formFactor: "420" },
          targets: [{ attribute: "aio_radiator" }, { attribute: "case_radiator_support" }],
        },
      ]);
      expect(
        CaseRadiatorRule.validate(asAny({ aio_radiator: "140", case_radiator_support: ["280"] }))
      ).toEqual([]);
      expect(
        codes(
          CaseRadiatorRule.validate(asAny({ aio_radiator: "140", case_radiator_support: ["360"] }))
        )
      ).toEqual(["CASE_RADIATOR_UNSUPPORTED"]);
      expect(
        codes(CaseRadiatorRule.validate(asAny({ aio_radiator: "240", case_radiator_support: [] })))
      ).toEqual(["SPEC_MISSING"]);
      expect(codes(CaseRadiatorRule.validate(asAny({})))).toEqual(["SPEC_MISSING", "SPEC_MISSING"]);
    });

    it("filters 120mm and 140mm series independently and handles undefined entries", () => {
      expect(CaseRadiatorRule.filter(asAny({ aio_radiator: "120" }))).toEqual({
        case_radiator_support: ["120", "240", "360"],
      });
      expect(CaseRadiatorRule.filter(asAny({ aio_radiator: "280" }))).toEqual({
        case_radiator_support: ["280", "420"],
      });
      expect(CaseRadiatorRule.filter(asAny({ aio_radiator: "420" }))).toEqual({
        case_radiator_support: ["420"],
      });
      expect(CaseRadiatorRule.filter(asAny({ case_radiator_support: ["280"] }))).toEqual({
        aio_radiator: ["140", "280"],
      });
      expect(CaseRadiatorRule.filter(asAny({ case_radiator_support: [undefined] }))).toEqual({
        aio_radiator: [],
      });
      expect(CaseRadiatorRule.filter(asAny({}))).toEqual({});
    });
  });

  describe("M2SlotRule", () => {
    const m2 = { interface: "M.2 PCIe" };
    const sata = { interface: "SATA" };

    it("defaults missing slot count to 1, respects explicit count 0, and sums multiple M.2 entries", () => {
      expect(
        M2SlotRule.validate(
          asAny({
            mainboard_storage: [{ form_factor: "M.2 PCIe" }],
            ssds: [m2],
          })
        )
      ).toEqual([]);
      expect(
        M2SlotRule.validate(
          asAny({
            mainboard_storage: [
              { form_factor: "M.2 PCIe", count: 1 },
              { form_factor: "M.2 PCIe", count: 2 },
            ],
            ssds: [m2, m2, m2],
          })
        )
      ).toEqual([]);
      expect(
        M2SlotRule.validate(
          asAny({
            mainboard_storage: [{ form_factor: "M.2 PCIe", count: 0 }],
            ssds: [m2],
          })
        )
      ).toEqual([
        expect.objectContaining({ code: "M2_SLOT_EXCEEDED", params: { drives: 1, slots: 0 } }),
      ]);
    });

    it("passes when ssds is undefined or empty, and reports empty mainboard_storage when an M.2 SSD is present", () => {
      expect(
        M2SlotRule.validate(asAny({ mainboard_storage: [{ form_factor: "SATA", count: 4 }] }))
      ).toEqual([]);
      expect(M2SlotRule.validate(asAny({ ssds: [] }))).toEqual([]);
      expect(codes(M2SlotRule.validate(asAny({ mainboard_storage: [], ssds: [m2] })))).toEqual([
        "SPEC_MISSING",
      ]);
    });

    it("emits missing SSD interface issues alongside missing mainboard storage or slot exceeded", () => {
      expect(codes(M2SlotRule.validate(asAny({ ssds: [{ interface: undefined }, m2] })))).toEqual([
        "SPEC_MISSING",
        "SPEC_MISSING",
      ]);
      expect(
        codes(
          M2SlotRule.validate(
            asAny({
              mainboard_storage: [{ form_factor: "M.2 PCIe", count: 1 }],
              ssds: [m2, {}, m2],
            })
          )
        )
      ).toEqual(["SPEC_MISSING", "M2_SLOT_EXCEEDED"]);
      expect(
        codes(
          M2SlotRule.validate(
            asAny({
              mainboard_storage: [{ form_factor: "M.2 PCIe", count: 1 }],
              ssds: [sata],
            })
          )
        )
      ).toEqual([]);
    });

    it("filters mainboards when drives exceed slots and only excludes M.2 once slots are full", () => {
      expect(
        M2SlotRule.filter(
          asAny({
            mainboard_storage: [{ form_factor: "M.2 PCIe", count: 2 }],
            ssds: [m2],
          })
        )
      ).toEqual({
        mainboard_storage: { form_factor: ["M.2 PCIe"], count: [1, Number.MAX_SAFE_INTEGER] },
      });
      expect(
        M2SlotRule.filter(
          asAny({
            mainboard_storage: [{ form_factor: "M.2 PCIe", count: 1 }],
            ssds: [m2, m2],
          })
        )
      ).toEqual({
        mainboard_storage: { form_factor: ["M.2 PCIe"], count: [2, Number.MAX_SAFE_INTEGER] },
        ssds: { interface: ["SATA", "U.2", "mSATA"] },
      });
      expect(
        M2SlotRule.filter(
          asAny({
            mainboard_storage: [{ form_factor: "M.2 PCIe" }],
            ssds: [m2],
          })
        )
      ).toEqual({
        mainboard_storage: { form_factor: ["M.2 PCIe"], count: [1, Number.MAX_SAFE_INTEGER] },
        ssds: { interface: ["SATA", "U.2", "mSATA"] },
      });
      expect(
        M2SlotRule.filter(asAny({ mainboard_storage: [{ form_factor: "SATA", count: 4 }] }))
      ).toEqual({
        ssds: { interface: ["SATA", "U.2", "mSATA"] },
      });
      expect(M2SlotRule.filter(asAny({ ssds: [] }))).toEqual({});
    });
  });

  describe("PCIeRule", () => {
    it("requires count > 0 on an x16 slot and returns exact issue shape", () => {
      expect(
        PCIeRule.validate(
          asAny({
            graphic_card_pcie: [4],
            mainboard_pcie: [{ width: "x16", version: 4, count: 0 }],
          })
        )
      ).toEqual([
        {
          code: "PCIE_X16_SLOT_MISSING",
          params: {},
          targets: [{ attribute: "mainboard_pcie" }, { attribute: "graphic_card_pcie" }],
        },
      ]);
      expect(
        PCIeRule.validate(
          asAny({ mainboard_pcie: [undefined, { width: "x16", version: 4, count: 1 }] })
        )
      ).toEqual([]);
      expect(codes(PCIeRule.validate(asAny({ mainboard_pcie: [undefined] })))).toEqual([
        "PCIE_X16_SLOT_MISSING",
      ]);
    });

    it("reports missing or empty mainboard_pcie even without a graphic card", () => {
      expect(codes(PCIeRule.validate(asAny({})))).toEqual(["SPEC_MISSING"]);
      expect(codes(PCIeRule.validate(asAny({ mainboard_pcie: [] })))).toEqual(["SPEC_MISSING"]);
      expect(
        codes(PCIeRule.validate(asAny({ mainboard_pcie: [{ width: "x1", version: 4, count: 1 }] })))
      ).toEqual(["PCIE_X16_SLOT_MISSING"]);
    });

    it("returns empty filter when graphic_card_pcie is missing or empty", () => {
      expect(PCIeRule.filter(asAny({}))).toEqual({});
      expect(PCIeRule.filter(asAny({ graphic_card_pcie: [] }))).toEqual({});
    });
  });

  describe("PSUGraphicCardRule", () => {
    it("reports every graphic card whose minimum exceeds the PSU, along with missing specs", () => {
      expect(
        PSUGraphicCardRule.validate(
          asAny({ psu_wattage: 650, graphic_card_minimum_psu: [700, undefined, 850] })
        )
      ).toEqual([
        {
          code: "SPEC_MISSING",
          params: {
            product: Products.GRAPHIC_CARD,
            info: Infos.GRAPHIC_CARD_SPEC,
            attribute: "minimum_psu",
          },
          targets: [{ attribute: "graphic_card_minimum_psu", index: 1 }],
        },
        {
          code: "PSU_WATTAGE_TOO_LOW",
          params: { wattage: 650, minimum: 700 },
          targets: [
            { attribute: "psu_wattage" },
            { attribute: "graphic_card_minimum_psu", index: 0 },
          ],
        },
        {
          code: "PSU_WATTAGE_TOO_LOW",
          params: { wattage: 650, minimum: 850 },
          targets: [
            { attribute: "psu_wattage" },
            { attribute: "graphic_card_minimum_psu", index: 2 },
          ],
        },
      ]);
    });

    it("handles empty arrays and falsy 0 wattage", () => {
      expect(codes(PSUGraphicCardRule.validate(asAny({ graphic_card_minimum_psu: [] })))).toEqual([
        "SPEC_MISSING",
        "SPEC_MISSING",
      ]);
      expect(
        codes(
          PSUGraphicCardRule.validate(asAny({ psu_wattage: 750, graphic_card_minimum_psu: [] }))
        )
      ).toEqual(["SPEC_MISSING"]);
      expect(
        PSUGraphicCardRule.validate(asAny({ psu_wattage: 0, graphic_card_minimum_psu: [750] }))
      ).toEqual([]);
    });

    it("filters both sides together and skips non-positive minimums or wattage", () => {
      expect(
        PSUGraphicCardRule.filter(
          asAny({ psu_wattage: 850, graphic_card_minimum_psu: [undefined, 650, 750] })
        )
      ).toEqual({
        psu_wattage: [750, Number.MAX_SAFE_INTEGER],
        graphic_card_minimum_psu: [0, 850],
      });
      expect(
        PSUGraphicCardRule.filter(
          asAny({ psu_wattage: 0, graphic_card_minimum_psu: [undefined, 0] })
        )
      ).toEqual({});
      expect(PSUGraphicCardRule.filter(asAny({ graphic_card_minimum_psu: [] }))).toEqual({});
      expect(PSUGraphicCardRule.filter(asAny({}))).toEqual({});
    });
  });

  describe("PSUPowerRule", () => {
    it("passes at exact equality and reports all three targets when exceeded", () => {
      expect(
        PSUPowerRule.validate(
          asAny({ psu_wattage: 750, cpu_tdp: 150, graphic_card_tdp: [300, 300] })
        )
      ).toEqual([]);
      expect(
        PSUPowerRule.validate(
          asAny({ psu_wattage: 500, cpu_tdp: 120, graphic_card_tdp: [250, 200] })
        )
      ).toEqual([
        {
          code: "PSU_POWER_EXCEEDED",
          params: { wattage: 500, power: 570 },
          targets: [
            { attribute: "psu_wattage" },
            { attribute: "cpu_tdp" },
            { attribute: "graphic_card_tdp" },
          ],
        },
      ]);
    });

    it("handles missing or zero wattage and mixed null/undefined TDPs", () => {
      expect(PSUPowerRule.validate(asAny({ cpu_tdp: 200, graphic_card_tdp: [400] }))).toEqual([]);
      expect(
        PSUPowerRule.validate(asAny({ psu_wattage: 0, cpu_tdp: 200, graphic_card_tdp: [400] }))
      ).toEqual([]);
      expect(
        codes(
          PSUPowerRule.validate(
            asAny({ psu_wattage: 400, graphic_card_tdp: [undefined, null, 450] })
          )
        )
      ).toEqual(["PSU_POWER_EXCEEDED"]);
      expect(codes(PSUPowerRule.validate(asAny({ psu_wattage: 200, cpu_tdp: 250 })))).toEqual([
        "PSU_POWER_EXCEEDED",
      ]);
    });

    it("filters only psu_wattage when total power is positive", () => {
      expect(PSUPowerRule.filter(asAny({ cpu_tdp: 125 }))).toEqual({
        psu_wattage: [125, Number.MAX_SAFE_INTEGER],
      });
      expect(PSUPowerRule.filter(asAny({ graphic_card_tdp: [undefined, null, 320] }))).toEqual({
        psu_wattage: [320, Number.MAX_SAFE_INTEGER],
      });
      expect(PSUPowerRule.filter(asAny({ cpu_tdp: 125, graphic_card_tdp: [320, 150] }))).toEqual({
        psu_wattage: [595, Number.MAX_SAFE_INTEGER],
      });
      expect(PSUPowerRule.filter(asAny({ cpu_tdp: 0, graphic_card_tdp: [0] }))).toEqual({});
      expect(PSUPowerRule.filter(asAny({}))).toEqual({});
    });
  });

  describe("RAMRule", () => {
    const board = {
      main_board_interface: "DDR5",
      main_board_form_factor: "DIMM",
      main_board_slot: 4,
    };

    it("reports RAM_FORM_FACTOR_MISMATCH and RAM_SLOT_EXCEEDED with exact targets", () => {
      expect(
        RAMRule.validate(
          asAny({
            ...board,
            rams: [{ interface: "DDR5", form_factor: "SO-DIMM", kit: 2 }],
          })
        )
      ).toEqual([
        {
          code: "RAM_FORM_FACTOR_MISMATCH",
          params: { ramFormFactor: "SO-DIMM", mainboardFormFactor: "DIMM" },
          targets: [{ attribute: "rams", index: 0 }, { attribute: "main_board_form_factor" }],
        },
      ]);

      expect(
        RAMRule.validate(
          asAny({
            ...board,
            rams: [
              { interface: "DDR5", form_factor: "DIMM", kit: 2 },
              { interface: "DDR5", form_factor: "DIMM", kit: 4 },
            ],
          })
        )
      ).toEqual([
        {
          code: "RAM_SLOT_EXCEEDED",
          params: { sticks: 6, slots: 4 },
          targets: [{ attribute: "main_board_slot" }, { attribute: "rams" }],
        },
      ]);
    });

    it("reports missing interface, form_factor, kit (including 0), and undefined entries", () => {
      expect(
        RAMRule.validate(
          asAny({
            ...board,
            rams: [undefined, { kit: 0 }],
          })
        )
      ).toEqual([
        {
          code: "SPEC_MISSING",
          params: { product: Products.RAM, info: Infos.RAM_SPEC, attribute: undefined },
          targets: [{ attribute: "rams", index: 0 }],
        },
        {
          code: "SPEC_MISSING",
          params: { product: Products.RAM, info: Infos.RAM_SPEC, attribute: "interface" },
          targets: [{ attribute: "rams", index: 1 }],
        },
        {
          code: "SPEC_MISSING",
          params: { product: Products.RAM, info: Infos.RAM_SPEC, attribute: "form_factor" },
          targets: [{ attribute: "rams", index: 1 }],
        },
        {
          code: "SPEC_MISSING",
          params: { product: Products.RAM, info: Infos.RAM_SPEC, attribute: "kit" },
          targets: [{ attribute: "rams", index: 1 }],
        },
      ]);
    });

    it("reports missing mainboard specs and missing or empty rams", () => {
      expect(codes(RAMRule.validate(asAny({})))).toEqual([
        "SPEC_MISSING",
        "SPEC_MISSING",
        "SPEC_MISSING",
        "SPEC_MISSING",
      ]);
      expect(codes(RAMRule.validate(asAny({ ...board, rams: [] })))).toEqual(["SPEC_MISSING"]);
      expect(
        RAMRule.validate(
          asAny({
            rams: [{ interface: "DDR4", form_factor: "DIMM", kit: 2 }],
          })
        ).map((item) => item.code)
      ).toEqual(["SPEC_MISSING", "SPEC_MISSING", "SPEC_MISSING"]);
    });

    it("filters RAM attributes, clamps vacant slots at 0, and handles partial or duplicate RAM entries", () => {
      expect(RAMRule.filter(asAny(board))).toEqual({
        rams: { interface: ["DDR5"], form_factor: ["DIMM"], kit: [0, 4] },
      });

      expect(
        RAMRule.filter(
          asAny({
            main_board_slot: 4,
            rams: [
              { interface: "DDR5", form_factor: "DIMM", kit: 2 },
              { interface: "DDR5", form_factor: "DIMM", kit: 4 },
            ],
          })
        )
      ).toEqual({
        rams: { kit: [0, 0] },
        main_board_form_factor: ["DIMM", "DIMM"],
        main_board_interface: ["DDR5", "DDR5"],
        main_board_slot: [6, Number.MAX_SAFE_INTEGER],
      });

      expect(
        RAMRule.filter(asAny({ main_board_slot: 4, rams: [undefined, { interface: "DDR5" }] }))
      ).toEqual({
        rams: { kit: [0, 4] },
        main_board_interface: ["DDR5"],
      });

      expect(RAMRule.filter(asAny({ rams: [undefined] }))).toEqual({});
      expect(RAMRule.filter(asAny({ main_board_slot: 0 }))).toEqual({});
      expect(RAMRule.filter(asAny({}))).toEqual({});
    });
  });
});

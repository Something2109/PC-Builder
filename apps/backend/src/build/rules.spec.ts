import Build from "@pc-builder/shared/build";
import CaseMainboardRule from "@pc-builder/shared/build/rule/CaseMainboardRule";
import CasePSURule from "@pc-builder/shared/build/rule/CasePSURule";
import PCIeRule from "@pc-builder/shared/build/rule/PCIeRule";
import RAMRule from "@pc-builder/shared/build/rule/RAMRule";
import MainboardAIOSocketRule from "@pc-builder/shared/build/rule/socket/MainboardAIOSocketRule";
import MainboardCPUBlockSocketRule from "@pc-builder/shared/build/rule/socket/MainboardCPUBlockSocketRule";
import MainboardCoolerSocketRule from "@pc-builder/shared/build/rule/socket/MainboardCoolerSocketRule";
import { Infos, Products } from "@pc-builder/shared/part";

/* eslint-disable @typescript-eslint/no-explicit-any */
const asAny = (value: unknown) => value as any;

describe("Build rules", () => {
  it("has unique rule names (results are keyed by name)", () => {
    const names = [Build.Rule.Product, ...Build.Rule.Attribute].map((rule) => rule.name);
    expect(new Set(names).size).toBe(names.length);
  });

  describe("CasePSURule", () => {
    const base = {
      psu_form_factor: "ATX",
      case_psu_support: ["ATX"],
      psu_length: 150,
      case_psu_length: 200,
    };

    it("passes a compatible PSU", () => {
      expect(CasePSURule.validate(asAny(base))).toBeUndefined();
    });

    it("rejects an unsupported form factor", () => {
      const result = CasePSURule.validate(asAny({ ...base, case_psu_support: ["SFX"] }));
      expect(result).toEqual(expect.stringContaining("form factor"));
    });

    it("does not report a form factor error when the case support is unknown", () => {
      const result = CasePSURule.validate(asAny({ ...base, case_psu_support: [] }));
      expect(typeof result).not.toBe("string");
    });

    it("rejects a PSU longer than the case supports", () => {
      const result = CasePSURule.validate(asAny({ ...base, psu_length: 250 }));
      expect(result).toEqual(expect.stringContaining("length"));
    });

    it("does not throw when the case PSU support is missing", () => {
      expect(() =>
        CasePSURule.validate(asAny({ ...base, case_psu_support: undefined }))
      ).not.toThrow();
    });
  });

  describe("RAMRule", () => {
    const ram = { interface: "DDR5", form_factor: "DIMM", kit: 2 };
    const board = {
      main_board_interface: "DDR5",
      main_board_form_factor: "DIMM",
      main_board_slot: 4,
    };

    it("passes compatible RAM", () => {
      expect(RAMRule.validate(asAny({ ...board, rams: [ram, ram] }))).toBeUndefined();
    });

    it("reports too many sticks for the mainboard", () => {
      const result = RAMRule.validate(asAny({ ...board, rams: [ram, ram, ram] })) as any;
      expect(result.incompatible.main_board_slot).toEqual(expect.stringContaining("exceed"));
    });

    it("only reports errors for the incompatible kit", () => {
      const result = RAMRule.validate(
        asAny({ ...board, rams: [ram, { ...ram, interface: "DDR4" }] })
      ) as any;
      expect(result.incompatible.rams[0]).toBeUndefined();
      expect(result.incompatible.rams[1]).toEqual([expect.stringContaining("DDR4")]);
      expect(result.missing).toBeUndefined();
    });

    it("separates missing RAM information from incompatibilities", () => {
      const result = RAMRule.validate(
        asAny({ ...board, rams: [{ interface: "DDR5", form_factor: "DIMM" }] })
      ) as any;
      expect(result.incompatible).toBeUndefined();
      expect(result.missing.rams[0]).toEqual(["RAM kit is not specified."]);
    });

    it("filters mainboards with at least as many slots as RAM sticks", () => {
      const filter = RAMRule.filter(asAny({ rams: [ram, ram] })) as any;
      expect(filter.main_board_slot).toEqual([4, Number.MAX_SAFE_INTEGER]);
    });

    it("filters RAM kits by the remaining vacant slots", () => {
      const filter = RAMRule.filter(asAny({ ...board, rams: [ram] })) as any;
      expect(filter.rams.kit).toEqual([0, 2]);
    });
  });

  describe("PCIeRule", () => {
    const x16 = (version: number, count = 1) => ({ width: "x16", version, count });

    it("rejects a mainboard without a PCIe x16 slot", () => {
      const result = PCIeRule.validate(
        asAny({ graphic_card_pcie: [4], mainboard_pcie: [{ width: "x1", version: 4, count: 2 }] })
      );
      expect(result).toEqual(expect.stringContaining("x16"));
    });

    it("does not filter graphic cards by PCIe version (backward compatible)", () => {
      const filter = PCIeRule.filter(asAny({ mainboard_pcie: [x16(3)] })) as any;
      expect(filter.graphic_card_pcie).toBeUndefined();
    });

    it("requires an x16 slot when filtering mainboards for a graphic card", () => {
      const filter = PCIeRule.filter(asAny({ graphic_card_pcie: [5] })) as any;
      expect(filter.mainboard_pcie).toEqual({ width: ["x16"] });
    });

    it("passes a newer card in an older x16 slot", () => {
      expect(
        PCIeRule.validate(asAny({ graphic_card_pcie: [5], mainboard_pcie: [x16(3)] }))
      ).toBeUndefined();
    });
  });

  describe.each([
    ["MainboardCoolerSocketRule", MainboardCoolerSocketRule, "cooler_socket"],
    ["MainboardAIOSocketRule", MainboardAIOSocketRule, "aio_socket"],
    ["MainboardCPUBlockSocketRule", MainboardCPUBlockSocketRule, "cpu_block_socket"],
  ])("%s", (_, rule: any, key) => {
    it("does not throw when the socket list is missing", () => {
      expect(() => rule.validate({ mainboard_socket: "AM5" })).not.toThrow();
      expect(rule.validate({ mainboard_socket: "AM5" }).missing).toHaveProperty(key);
    });

    it("rejects an incompatible socket", () => {
      expect(rule.validate({ mainboard_socket: "AM5", [key]: ["LGA1700"] })).toEqual(
        expect.any(String)
      );
    });
  });

  it("CaseMainboardRule does not throw when the case support is missing", () => {
    expect(() => CaseMainboardRule.validate(asAny({ mainboard_form_factor: "ATX" }))).not.toThrow();
  });

  describe("ProductCompatibleRule", () => {
    it("requires a graphic card when the CPU has no integrated graphics", () => {
      const result = Build.Rule.Product.validate(asAny({ cpu: { id: "cpu" } }));
      expect(result[Products.GRAPHIC_CARD]).toBeDefined();
    });

    it("does not require a graphic card when the CPU has integrated graphics", () => {
      const result = Build.Rule.Product.validate(
        asAny({ cpu: { id: "cpu", [Infos.GPU_SPEC]: { family: "Intel UHD" } } })
      );
      expect(result[Products.GRAPHIC_CARD]).toBeUndefined();
    });

    it("does not require integrated graphics when a graphic card is present", () => {
      const result = Build.Rule.Product.validate(
        asAny({ cpu: { id: "cpu" }, graphic_card: [{ id: "gpu" }] })
      );
      expect(result[Products.GRAPHIC_CARD]).toBeUndefined();
    });

    it("makes the validation fetch the CPU graphics info", () => {
      expect(Build.Product.ValidateAttributes[Products.CPU]?.[Infos.GPU_SPEC]).toContain("family");
    });
  });
});

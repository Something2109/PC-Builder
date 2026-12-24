import Build from "@pc-builder/shared/build";
import { IssueDraft } from "@pc-builder/shared/build/issue";
import CaseMainboardRule from "@pc-builder/shared/build/rule/CaseMainboardRule";
import CasePSURule from "@pc-builder/shared/build/rule/CasePSURule";
import PCIeRule from "@pc-builder/shared/build/rule/PCIeRule";
import RAMRule from "@pc-builder/shared/build/rule/RAMRule";
import CPUMainboardSocketRule from "@pc-builder/shared/build/rule/socket/CPUMainboardSocketRule";
import MainboardAIOSocketRule from "@pc-builder/shared/build/rule/socket/MainboardAIOSocketRule";
import MainboardCPUBlockSocketRule from "@pc-builder/shared/build/rule/socket/MainboardCPUBlockSocketRule";
import MainboardCoolerSocketRule from "@pc-builder/shared/build/rule/socket/MainboardCoolerSocketRule";
import { Infos, Products } from "@pc-builder/shared/part";

/* eslint-disable @typescript-eslint/no-explicit-any */
const asAny = (value: unknown) => value as any;
const codes = (drafts: IssueDraft[]) => drafts.map((draft) => draft.code);

describe("Build rules", () => {
  it("has unique rule names", () => {
    const names = [Build.Rule.Product, ...Build.Rule.Attribute].map((rule) => rule.name);
    expect(new Set(names).size).toBe(names.length);
  });

  describe("CPUMainboardSocketRule", () => {
    it("passes matching sockets", () => {
      expect(
        CPUMainboardSocketRule.validate(asAny({ cpu_socket: "AM5", mainboard_socket: "AM5" }))
      ).toEqual([]);
    });

    it("reports a socket mismatch on both parts", () => {
      const [issue] = CPUMainboardSocketRule.validate(
        asAny({ cpu_socket: "LGA1700", mainboard_socket: "AM5" })
      );
      expect(issue).toEqual({
        code: "CPU_SOCKET_MISMATCH",
        params: { cpuSocket: "LGA1700", mainboardSocket: "AM5" },
        targets: [{ attribute: "cpu_socket" }, { attribute: "mainboard_socket" }],
      });
    });

    it("accepts a CPU with several sockets on a mainboard with any of them", () => {
      const validate = (mainboard_socket: string) =>
        codes(
          CPUMainboardSocketRule.validate(asAny({ cpu_socket: "LGA775, PGA478", mainboard_socket }))
        );
      expect(validate("LGA775")).toEqual([]);
      expect(validate("PGA478")).toEqual([]);
      expect(validate("PGA47")).toEqual(["CPU_SOCKET_MISMATCH"]);
    });

    it("filters the mainboards by every socket of the CPU", () => {
      expect(CPUMainboardSocketRule.filter(asAny({ cpu_socket: "LGA775, PGA478" }))).toEqual({
        mainboard_socket: ["LGA775", "PGA478"],
      });
    });

    it("reports the missing socket as SPEC_MISSING", () => {
      const issues = CPUMainboardSocketRule.validate(asAny({ cpu_socket: "AM5" }));
      expect(issues).toEqual([
        {
          code: "SPEC_MISSING",
          params: { product: Products.MAIN, info: Infos.MAIN_SPEC, attribute: "socket" },
          targets: [{ attribute: "mainboard_socket" }],
        },
      ]);
    });
  });

  describe("CasePSURule", () => {
    const base = {
      psu_form_factor: "ATX",
      case_psu_support: ["ATX"],
      psu_length: 150,
      case_psu_length: 200,
    };

    it("passes a compatible PSU", () => {
      expect(CasePSURule.validate(asAny(base))).toEqual([]);
    });

    it("rejects an unsupported form factor", () => {
      expect(codes(CasePSURule.validate(asAny({ ...base, case_psu_support: ["SFX"] })))).toEqual([
        "CASE_PSU_FORM_FACTOR_UNSUPPORTED",
      ]);
    });

    it("only reports missing data when the case support is unknown", () => {
      expect(codes(CasePSURule.validate(asAny({ ...base, case_psu_support: [] })))).toEqual([
        "SPEC_MISSING",
      ]);
    });

    it("rejects a PSU longer than the case supports", () => {
      const [issue] = CasePSURule.validate(asAny({ ...base, psu_length: 250 }));
      expect(issue).toMatchObject({
        code: "PSU_TOO_LONG",
        params: { length: 250, maxLength: 200 },
      });
    });

    it("still checks the length when the form factor data is missing", () => {
      expect(
        codes(
          CasePSURule.validate(asAny({ ...base, case_psu_support: undefined, psu_length: 250 }))
        )
      ).toEqual(["SPEC_MISSING", "PSU_TOO_LONG"]);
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
      expect(RAMRule.validate(asAny({ ...board, rams: [ram, ram] }))).toEqual([]);
    });

    it("reports too many sticks as a capacity issue", () => {
      const [issue] = RAMRule.validate(asAny({ ...board, rams: [ram, ram, ram] }));
      expect(issue).toMatchObject({ code: "RAM_SLOT_EXCEEDED", params: { sticks: 6, slots: 4 } });
    });

    it("targets only the incompatible kit", () => {
      const [issue] = RAMRule.validate(
        asAny({ ...board, rams: [ram, { ...ram, interface: "DDR4" }] })
      );
      expect(issue).toEqual({
        code: "RAM_INTERFACE_MISMATCH",
        params: { ramInterface: "DDR4", mainboardInterface: "DDR5" },
        targets: [{ attribute: "rams", index: 1 }, { attribute: "main_board_interface" }],
      });
    });

    it("reports a missing kit size as SPEC_MISSING on that kit", () => {
      const [issue] = RAMRule.validate(
        asAny({ ...board, rams: [{ interface: "DDR5", form_factor: "DIMM" }] })
      );
      expect(issue).toEqual({
        code: "SPEC_MISSING",
        params: { product: Products.RAM, info: Infos.RAM_SPEC, attribute: "kit" },
        targets: [{ attribute: "rams", index: 0 }],
      });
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
      expect(
        codes(
          PCIeRule.validate(
            asAny({
              graphic_card_pcie: [4],
              mainboard_pcie: [{ width: "x1", version: 4, count: 2 }],
            })
          )
        )
      ).toEqual(["PCIE_X16_SLOT_MISSING"]);
    });

    it("passes a newer card in an older x16 slot", () => {
      expect(
        PCIeRule.validate(asAny({ graphic_card_pcie: [5], mainboard_pcie: [x16(3)] }))
      ).toEqual([]);
    });

    it("reports missing mainboard PCIe data", () => {
      expect(codes(PCIeRule.validate(asAny({ graphic_card_pcie: [5] })))).toEqual(["SPEC_MISSING"]);
    });

    it("does not filter graphic cards by PCIe version (backward compatible)", () => {
      const filter = PCIeRule.filter(asAny({ mainboard_pcie: [x16(3)] })) as any;
      expect(filter.graphic_card_pcie).toBeUndefined();
    });

    it("requires an x16 slot when filtering mainboards for a graphic card", () => {
      const filter = PCIeRule.filter(asAny({ graphic_card_pcie: [5] })) as any;
      expect(filter.mainboard_pcie).toEqual({ width: ["x16"] });
    });
  });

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
    it("reports a missing socket list as SPEC_MISSING", () => {
      expect(rule.validate({ mainboard_socket: "AM5" })).toEqual([
        expect.objectContaining({ code: "SPEC_MISSING", targets: [{ attribute: key }] }),
      ]);
    });

    it("rejects an unsupported socket", () => {
      expect(rule.validate({ mainboard_socket: "AM5", [key]: ["LGA1700"] })).toEqual([
        expect.objectContaining({
          code: "COOLER_SOCKET_UNSUPPORTED",
          params: { product, mainboardSocket: "AM5" },
        }),
      ]);
    });
  });

  it("CaseMainboardRule reports a form factor that does not fit", () => {
    expect(
      codes(
        CaseMainboardRule.validate(
          asAny({ mainboard_form_factor: "E-ATX", case_main_support: ["ATX", "mATX"] })
        )
      )
    ).toEqual(["CASE_MAINBOARD_FORM_FACTOR_UNSUPPORTED"]);
  });

  describe("ProductCompatibleRule", () => {
    const complete = {
      cpu: { id: "cpu", [Infos.GPU_SPEC]: { family: "Intel UHD" } },
      mainboard: { id: "mb" },
      ram: [{ id: "ram" }],
      ssd: [{ id: "ssd" }],
      psu: { id: "psu" },
      case: { id: "case" },
      cooler: { id: "cooler" },
    };

    it("passes a complete build", () => {
      expect(Build.Rule.Product.validate(asAny(complete))).toEqual([]);
    });

    it("reports each missing required part", () => {
      const issues = Build.Rule.Product.validate(asAny({ ...complete, psu: undefined, ram: [] }));
      expect(issues.map((issue) => [issue.code, issue.params])).toEqual([
        ["PART_REQUIRED", { product: Products.RAM }],
        ["PART_REQUIRED", { product: Products.PSU }],
      ]);
    });

    it("requires a graphic card when the CPU has no integrated graphics", () => {
      expect(
        codes(Build.Rule.Product.validate(asAny({ ...complete, cpu: { id: "cpu" } })))
      ).toEqual(["GRAPHIC_CARD_REQUIRED"]);
    });

    it("does not require integrated graphics when a graphic card is present", () => {
      expect(
        Build.Rule.Product.validate(
          asAny({ ...complete, cpu: { id: "cpu" }, graphic_card: [{ id: "gpu" }] })
        )
      ).toEqual([]);
    });

    it("reports a conflict when several coolers are selected", () => {
      expect(
        codes(Build.Rule.Product.validate(asAny({ ...complete, aio: { id: "aio" } })))
      ).toEqual(["COOLER_MULTIPLE"]);
    });

    it("reports the missing custom loop parts", () => {
      const issues = Build.Rule.Product.validate(
        asAny({ ...complete, cooler: undefined, cpu_block: { id: "block" } })
      );
      expect(issues.map((issue) => [issue.code, issue.params])).toEqual([
        ["CUSTOM_LOOP_PART_REQUIRED", { product: Products.RADIATOR }],
        ["CUSTOM_LOOP_PART_REQUIRED", { product: Products.PUMP }],
      ]);
    });

    it("makes the validation fetch the CPU graphics info", () => {
      expect(Build.Product.ValidateAttributes[Products.CPU]?.[Infos.GPU_SPEC]).toContain("family");
    });
  });
});

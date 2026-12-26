import Build from "@pc-builder/shared/build";
import { IssueDraft } from "@pc-builder/shared/build/issue";
import CaseCoolerRule from "@pc-builder/shared/build/rule/CaseCoolerRule";
import CaseGraphicCardRule from "@pc-builder/shared/build/rule/CaseGraphicCardRule";
import CaseMainboardRule from "@pc-builder/shared/build/rule/CaseMainboardRule";
import CasePSURule from "@pc-builder/shared/build/rule/CasePSURule";
import CaseRadiatorRule from "@pc-builder/shared/build/rule/CaseRadiatorRule";
import M2SlotRule from "@pc-builder/shared/build/rule/M2SlotRule";
import PSUGraphicCardRule from "@pc-builder/shared/build/rule/PSUGraphicCardRule";
import PSUPowerRule from "@pc-builder/shared/build/rule/PSUPowerRule";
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

  it("reads the chosen parts of a product which can have several", () => {
    const { RelevantFilterAttributes } = Build.Product;
    expect(RelevantFilterAttributes[Products.SSD]?.[Products.SSD]).toBeDefined();
    expect(RelevantFilterAttributes[Products.RAM]?.[Products.RAM]).toBeDefined();
    expect(RelevantFilterAttributes[Products.CPU]?.[Products.CPU]).toBeUndefined();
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

  it("checks the size of the cooler and of the graphic cards in every build", () => {
    expect(Build.Rule.Attribute).toEqual(
      expect.arrayContaining([CaseCoolerRule, CaseGraphicCardRule])
    );
  });

  describe("CaseCoolerRule", () => {
    const validate = (build: object) => CaseCoolerRule.validate(asAny(build));

    it("passes a cooler up to the limit of the case", () => {
      expect(validate({ cooler_height: 163, case_max_cooler_height: 170 })).toEqual([]);
      expect(validate({ cooler_height: 170, case_max_cooler_height: 170 })).toEqual([]);
    });

    it("rejects a cooler taller than the case supports", () => {
      expect(validate({ cooler_height: 169, case_max_cooler_height: 160 })).toEqual([
        {
          code: "COOLER_TOO_TALL",
          params: { height: 169, maxHeight: 160 },
          targets: [{ attribute: "cooler_height" }, { attribute: "case_max_cooler_height" }],
        },
      ]);
    });

    it("reports the missing data", () => {
      expect(codes(validate({ cooler_height: 169 }))).toEqual(["SPEC_MISSING"]);
      expect(codes(validate({}))).toEqual(["SPEC_MISSING", "SPEC_MISSING"]);
    });

    it("filters the coolers by the case, and the cases by the cooler", () => {
      expect(CaseCoolerRule.filter(asAny({ case_max_cooler_height: 160 }))).toEqual({
        cooler_height: [0, 160],
      });
      expect(CaseCoolerRule.filter(asAny({ cooler_height: 169 }))).toEqual({
        case_max_cooler_height: [169, Number.MAX_SAFE_INTEGER],
      });
    });

    it("measures the whole cooler, not its fan", () => {
      expect(CaseCoolerRule.attributes.cooler_height[1]).toBe(Infos.RADIATOR_SPEC);
    });
  });

  describe("CaseGraphicCardRule", () => {
    const validate = (build: object) => CaseGraphicCardRule.validate(asAny(build));

    it("rejects only the graphic cards longer than the case supports", () => {
      expect(
        validate({ graphic_card_length: [300, 358.5, 330], case_max_graphic_card_length: 330 })
      ).toEqual([
        {
          code: "GRAPHIC_CARD_TOO_LONG",
          params: { length: 358.5, maxLength: 330 },
          targets: [
            { attribute: "graphic_card_length", index: 1 },
            { attribute: "case_max_graphic_card_length" },
          ],
        },
      ]);
    });

    it("still checks the other graphic cards when the length of one is missing", () => {
      expect(
        codes(
          validate({ graphic_card_length: [undefined, 350], case_max_graphic_card_length: 330 })
        )
      ).toEqual(["SPEC_MISSING", "GRAPHIC_CARD_TOO_LONG"]);
      expect(codes(validate({ graphic_card_length: [350] }))).toEqual(["SPEC_MISSING"]);
    });

    it("filters the graphic cards by the case, but never hides the cases", () => {
      expect(CaseGraphicCardRule.filter(asAny({ case_max_graphic_card_length: 330 }))).toEqual({
        graphic_card_length: [0, 330],
      });
      expect(CaseGraphicCardRule.filter(asAny({ graphic_card_length: [350] }))).toEqual({});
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

  describe("CaseRadiatorRule", () => {
    const check = (aio_radiator: string | undefined, case_radiator_support?: string[]) =>
      codes(CaseRadiatorRule.validate(asAny({ aio_radiator, case_radiator_support })));

    it("passes a listed size, and a shorter one with the same fans", () => {
      expect(check("240", ["120", "240", "240"])).toEqual([]);
      expect(check("240", ["120", "360"])).toEqual([]);
      expect(check("280", ["420"])).toEqual([]);
    });

    it("rejects a longer radiator, or one with wider fans", () => {
      expect(check("360", ["120", "240", "280"])).toEqual(["CASE_RADIATOR_UNSUPPORTED"]);
      expect(check("280", ["120", "240", "360"])).toEqual(["CASE_RADIATOR_UNSUPPORTED"]);
    });

    it("reports unknown sizes as missing", () => {
      expect(check(undefined, ["240"])).toEqual(["SPEC_MISSING"]);
      expect(check("240")).toEqual(["SPEC_MISSING"]);
    });

    it("filters both parts by the sizes which fit", () => {
      expect(CaseRadiatorRule.filter(asAny({ aio_radiator: "240" }))).toEqual({
        case_radiator_support: ["240", "360"],
      });
      expect(CaseRadiatorRule.filter(asAny({ case_radiator_support: ["140", "360"] }))).toEqual({
        aio_radiator: ["120", "140", "240", "360"],
      });
    });
  });

  describe("M2SlotRule", () => {
    const m2 = { interface: "M.2 PCIe" };
    const sata = { interface: "SATA", form_factor: "M.2 2280" };
    const slots = (count: number) => [
      { form_factor: "SATA", count: 4 },
      { form_factor: "M.2 PCIe", count },
    ];
    const check = (mainboard_storage: unknown, ssds: unknown) =>
      M2SlotRule.validate(asAny({ mainboard_storage, ssds }));

    it("passes as many drives as slots", () => {
      expect(check(slots(2), [m2, m2])).toEqual([]);
    });

    it("rejects one drive too many, and targets only the M.2 drives", () => {
      expect(check(slots(1), [m2, sata, m2])).toEqual([
        {
          code: "M2_SLOT_EXCEEDED",
          params: { drives: 2, slots: 1 },
          targets: [
            { attribute: "mainboard_storage" },
            { attribute: "ssds", index: 0 },
            { attribute: "ssds", index: 2 },
          ],
        },
      ]);
    });

    it("rejects an M.2 drive on a mainboard which lists no M.2 slot", () => {
      const [issue] = check([{ form_factor: "SATA", count: 4 }], [m2]);
      expect(issue).toMatchObject({ code: "M2_SLOT_EXCEEDED", params: { drives: 1, slots: 0 } });
    });

    it("reports unknown data only where it matters", () => {
      expect(codes(check(undefined, [m2]))).toEqual(["SPEC_MISSING"]);
      expect(codes(check(undefined, [sata]))).toEqual([]);
      expect(codes(check(slots(1), [m2, undefined]))).toEqual(["SPEC_MISSING"]);
    });

    it("filters the mainboards by the drives, and the drives once the slots are taken", () => {
      expect(M2SlotRule.filter(asAny({ ssds: [m2, m2, sata] }))).toEqual({
        mainboard_storage: { form_factor: ["M.2 PCIe"], count: [2, Number.MAX_SAFE_INTEGER] },
      });
      expect(M2SlotRule.filter(asAny({ mainboard_storage: slots(1) }))).toEqual({});
      expect(
        (M2SlotRule.filter(asAny({ mainboard_storage: slots(1), ssds: [m2] })) as any).ssds
      ).toEqual({ interface: ["SATA", "U.2", "mSATA"] });
    });
  });

  describe("PSUGraphicCardRule", () => {
    const check = (psu_wattage: number | undefined, graphic_card_minimum_psu: unknown) =>
      PSUGraphicCardRule.validate(asAny({ psu_wattage, graphic_card_minimum_psu }));

    it("passes a PSU with exactly the minimum", () => {
      expect(check(750, [750])).toEqual([]);
    });

    it("rejects a weaker PSU, and targets the card which needs more", () => {
      expect(check(650, [550, 750])).toEqual([
        {
          code: "PSU_WATTAGE_TOO_LOW",
          params: { wattage: 650, minimum: 750 },
          targets: [
            { attribute: "psu_wattage" },
            { attribute: "graphic_card_minimum_psu", index: 1 },
          ],
        },
      ]);
    });

    it("reports missing data", () => {
      expect(codes(check(undefined, [750]))).toEqual(["SPEC_MISSING"]);
      expect(codes(check(750, [undefined]))).toEqual(["SPEC_MISSING"]);
    });

    it("filters both parts", () => {
      expect(PSUGraphicCardRule.filter(asAny({ graphic_card_minimum_psu: [550, 750] }))).toEqual({
        psu_wattage: [750, Number.MAX_SAFE_INTEGER],
      });
      expect(PSUGraphicCardRule.filter(asAny({ psu_wattage: 650 }))).toEqual({
        graphic_card_minimum_psu: [0, 650],
      });
    });
  });

  describe("PSUPowerRule", () => {
    it("adds up the CPU and every graphic card", () => {
      const parts = { cpu_tdp: 150, graphic_card_tdp: [320, 320] };
      expect(PSUPowerRule.validate(asAny({ ...parts, psu_wattage: 850 }))).toEqual([]);
      const [issue] = PSUPowerRule.validate(asAny({ ...parts, psu_wattage: 750 }));
      expect(issue).toMatchObject({
        code: "PSU_POWER_EXCEEDED",
        params: { wattage: 750, power: 790 },
      });
    });

    it("stays silent about unknown power", () => {
      expect(
        PSUPowerRule.validate(asAny({ psu_wattage: 400, graphic_card_tdp: [undefined] }))
      ).toEqual([]);
      expect(PSUPowerRule.filter(asAny({ graphic_card_tdp: [undefined] }))).toEqual({});
    });
  });
});

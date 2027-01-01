import {
  BuildIssue,
  CategoryLabels,
  IssueCategory,
  IssueCodes,
  IssueMessages,
  IssueSeverity,
  filterIssues,
  formatIssue,
  groupIssuesByCategory,
  issue,
  summarizeIssues,
} from "@pc-builder/shared/build/issue";
import { Infos, Products } from "@pc-builder/shared/part";

const make = (overrides: Partial<BuildIssue>): BuildIssue =>
  ({
    code: "SPEC_MISSING",
    category: IssueCategory.MISSING_SPEC,
    severity: IssueSeverity.WARNING,
    params: {},
    products: [],
    parts: [],
    rule: "rule",
    message: "",
    ...overrides,
  }) as BuildIssue;

describe("Issue code helper", () => {
  it("builds issue drafts with zero, one, or multiple targets", () => {
    expect(issue("STORAGE_REQUIRED", {})).toEqual({
      code: "STORAGE_REQUIRED",
      params: {},
      targets: [],
    });

    expect(issue("PART_REQUIRED", { product: Products.PSU }, { product: Products.PSU })).toEqual({
      code: "PART_REQUIRED",
      params: { product: Products.PSU },
      targets: [{ product: Products.PSU }],
    });

    expect(
      issue(
        "RAM_INTERFACE_MISMATCH",
        { ramInterface: "DDR4", mainboardInterface: "DDR5" },
        { attribute: "rams", index: 1 },
        { attribute: "main_board_interface" }
      )
    ).toEqual({
      code: "RAM_INTERFACE_MISMATCH",
      params: { ramInterface: "DDR4", mainboardInterface: "DDR5" },
      targets: [{ attribute: "rams", index: 1 }, { attribute: "main_board_interface" }],
    });
  });

  it("defines a message formatter for every issue code and no extras", () => {
    expect(Object.keys(IssueMessages).sort()).toEqual([...IssueCodes].sort());
  });
});

describe("Issue messages", () => {
  it("provides a default English label for every IssueCategory", () => {
    expect(CategoryLabels).toEqual({
      [IssueCategory.MISSING_PART]: "Missing parts",
      [IssueCategory.CONFLICT]: "Conflicting parts",
      [IssueCategory.INCOMPATIBLE]: "Incompatible parts",
      [IssueCategory.SIZE_NOT_FIT]: "Size does not fit",
      [IssueCategory.CAPACITY_EXCEEDED]: "Not enough slots",
      [IssueCategory.INSUFFICIENT_POWER]: "Not enough power",
      [IssueCategory.MISSING_SPEC]: "Missing part information",
    });
    expect(Object.keys(CategoryLabels).sort()).toEqual(Object.values(IssueCategory).sort());
  });

  it("formats every remaining issue code message", () => {
    expect(formatIssue("PART_REQUIRED", { product: Products.RAM })).toBe("RAM is required.");
    expect(formatIssue("STORAGE_REQUIRED", {})).toBe(
      "At least one storage device (SSD or HDD) is required."
    );
    expect(formatIssue("GRAPHIC_CARD_REQUIRED", {})).toBe(
      "A graphic card is required because the CPU has no integrated graphics."
    );
    expect(formatIssue("COOLER_REQUIRED", {})).toBe(
      "At least one cooling solution (AIO, Cooler, or CPU Block) is required."
    );
    expect(formatIssue("CUSTOM_LOOP_PART_REQUIRED", { product: Products.RADIATOR })).toBe(
      "Radiator is required for a custom water cooling loop."
    );
    expect(formatIssue("COOLER_MULTIPLE", {})).toBe(
      "Only one cooling solution (AIO, Cooler, or CPU Block) is allowed."
    );
    expect(
      formatIssue("CPU_SOCKET_MISMATCH", { cpuSocket: "LGA1700", mainboardSocket: "AM5" })
    ).toBe("The CPU LGA1700 socket does not match the mainboard AM5 socket.");
    expect(
      formatIssue("COOLER_SOCKET_UNSUPPORTED", { product: Products.AIO, mainboardSocket: "AM5" })
    ).toBe("The AIO does not support the mainboard AM5 socket.");
    expect(
      formatIssue("COOLER_SOCKET_UNSUPPORTED", {
        product: Products.CPU_BLOCK,
        mainboardSocket: "LGA1700",
      })
    ).toBe("The CPU Block does not support the mainboard LGA1700 socket.");
    expect(
      formatIssue("RAM_INTERFACE_MISMATCH", {
        ramInterface: "DDR4",
        mainboardInterface: "DDR5",
      })
    ).toBe("The RAM interface DDR4 is not compatible with the mainboard interface DDR5.");
    expect(
      formatIssue("RAM_FORM_FACTOR_MISMATCH", {
        ramFormFactor: "SO-DIMM",
        mainboardFormFactor: "DIMM",
      })
    ).toBe("The RAM form factor SO-DIMM is not compatible with the mainboard form factor DIMM.");
    expect(formatIssue("PCIE_X16_SLOT_MISSING", {})).toBe(
      "The mainboard has no PCIe x16 slot for the graphic card."
    );
    expect(formatIssue("CASE_MAINBOARD_FORM_FACTOR_UNSUPPORTED", { formFactor: "EATX" })).toBe(
      "The case does not support the mainboard EATX form factor."
    );
    expect(formatIssue("CASE_PSU_FORM_FACTOR_UNSUPPORTED", { formFactor: "SFX" })).toBe(
      "The case does not support the PSU SFX form factor."
    );
    expect(formatIssue("COOLER_TOO_TALL", { height: 169, maxHeight: 160 })).toBe(
      "The cooler is 169mm tall, but the case only has room for 160mm."
    );
    expect(formatIssue("GRAPHIC_CARD_TOO_LONG", { length: 358.5, maxLength: 330 })).toBe(
      "The graphic card is 358.5mm long, but the case only has room for 330mm."
    );
    expect(formatIssue("CASE_RADIATOR_UNSUPPORTED", { formFactor: "360" })).toBe(
      "The case has no place for the 360mm radiator of the AIO."
    );
    expect(formatIssue("RAM_SLOT_EXCEEDED", { sticks: 6, slots: 4 })).toBe(
      "The total RAM stick(s): 6 exceed the mainboard's 4 RAM slot capacity."
    );
    expect(formatIssue("M2_SLOT_EXCEEDED", { drives: 2, slots: 1 })).toBe(
      "The build has 2 M.2 PCIe SSD(s), but the mainboard has 1 M.2 PCIe slot(s)."
    );
    expect(formatIssue("PSU_WATTAGE_TOO_LOW", { wattage: 650, minimum: 750 })).toBe(
      "The graphic card needs a PSU of at least 750W, but the PSU gives 650W."
    );
    expect(formatIssue("PSU_POWER_EXCEEDED", { wattage: 750, power: 790 })).toBe(
      "The CPU and the graphic card(s) draw at least 790W, more than the 750W of the PSU."
    );
  });

  it("uses the info label when SPEC_MISSING has no attribute, and falls back to raw keys", () => {
    expect(formatIssue("SPEC_MISSING", { product: Products.RAM, info: Infos.RAM_SPEC })).toBe(
      "RAM RAM Specs is not specified."
    );
    expect(
      formatIssue("SPEC_MISSING", {
        product: Products.MAIN,
        info: Infos.MAIN_SPEC,
        attribute: "socket",
      })
    ).toBe("Mainboard Socket is not specified.");
    expect(
      formatIssue("SPEC_MISSING", {
        product: Products.CPU,
        info: Infos.CPU_SPEC,
        attribute: "unknown_attr",
      })
    ).toBe("CPU unknown_attr is not specified.");
    expect(
      formatIssue("SPEC_MISSING", {
        product: "custom_part" as Products,
        info: "custom_info" as Infos,
      })
    ).toBe("custom_part custom_info is not specified.");
    expect(
      formatIssue("SPEC_MISSING", {
        product: "custom_part" as Products,
        info: "custom_info" as Infos,
        attribute: "foo",
      })
    ).toBe("custom_part foo is not specified.");
    expect(formatIssue("PART_REQUIRED", { product: "custom_part" as Products })).toBe(
      "custom_part is required."
    );
  });
});

describe("Issue filtering edge cases", () => {
  const issues = [
    make({
      code: "PART_REQUIRED",
      category: IssueCategory.MISSING_PART,
      severity: IssueSeverity.ERROR,
      products: [Products.PSU],
      parts: [],
    }),
    make({
      code: "CPU_SOCKET_MISMATCH",
      category: IssueCategory.INCOMPATIBLE,
      severity: IssueSeverity.ERROR,
      products: [Products.CPU, Products.MAIN],
      parts: ["cpu-1", "mb-1"],
    }),
    make({
      code: "RAM_INTERFACE_MISMATCH",
      category: IssueCategory.INCOMPATIBLE,
      severity: IssueSeverity.ERROR,
      products: [Products.RAM, Products.MAIN],
      parts: ["ram-1", "mb-1"],
    }),
    make({
      code: "SPEC_MISSING",
      category: IssueCategory.MISSING_SPEC,
      severity: IssueSeverity.WARNING,
      products: [Products.MAIN],
      parts: ["mb-1"],
    }),
  ];

  it("returns all issues as a new array when filter is omitted or empty", () => {
    const allDefault = filterIssues(issues);
    const allEmpty = filterIssues(issues, {});
    expect(allDefault).toEqual(issues);
    expect(allDefault).not.toBe(issues);
    expect(allEmpty).toEqual(issues);
  });

  it("supports array criteria for severity and code, and single criterion for category", () => {
    expect(
      filterIssues(issues, { severity: [IssueSeverity.ERROR, IssueSeverity.WARNING] })
    ).toHaveLength(4);
    expect(filterIssues(issues, { category: IssueCategory.INCOMPATIBLE })).toHaveLength(2);
    expect(
      filterIssues(issues, { code: ["PART_REQUIRED", "SPEC_MISSING"] }).map((item) => item.code)
    ).toEqual(["PART_REQUIRED", "SPEC_MISSING"]);
  });

  it("matches nothing for empty array criteria or contradicting criteria", () => {
    expect(filterIssues(issues, { severity: [] })).toEqual([]);
    expect(filterIssues(issues, { category: [] })).toEqual([]);
    expect(filterIssues(issues, { code: [] })).toEqual([]);
    expect(
      filterIssues(issues, {
        severity: IssueSeverity.WARNING,
        category: IssueCategory.INCOMPATIBLE,
      })
    ).toEqual([]);
    expect(filterIssues(issues, { product: Products.CASE })).toEqual([]);
    expect(filterIssues(issues, { part: "missing-id" })).toEqual([]);
  });

  it("groups issues preserving order and omits empty categories", () => {
    expect(groupIssuesByCategory([])).toEqual({});

    const groups = groupIssuesByCategory(issues);
    expect(groups).toEqual({
      [IssueCategory.MISSING_PART]: [issues[0]],
      [IssueCategory.INCOMPATIBLE]: [issues[1], issues[2]],
      [IssueCategory.MISSING_SPEC]: [issues[3]],
    });
    expect(groups[IssueCategory.SIZE_NOT_FIT]).toBeUndefined();
  });

  it("summarizes error-only builds as incompatible with zero warnings", () => {
    expect(summarizeIssues(issues.slice(0, 3))).toEqual({
      status: "incompatible",
      errors: 3,
      warnings: 0,
    });
  });
});

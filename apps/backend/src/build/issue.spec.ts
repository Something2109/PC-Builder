import {
  BuildIssue,
  CategorySeverity,
  CodeCategory,
  IssueCategory,
  IssueCodes,
  IssueMessages,
  IssueSeverity,
  filterIssues,
  formatIssue,
  groupIssuesByCategory,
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

describe("Build issues", () => {
  it("gives every code a category with a severity and a message", () => {
    for (const code of IssueCodes) {
      expect(Object.values(IssueCategory)).toContain(CodeCategory[code]);
      expect(CategorySeverity[CodeCategory[code]]).toBeDefined();
      expect(IssueMessages[code]).toBeInstanceOf(Function);
    }
  });

  it("only treats missing specs as warnings", () => {
    const warnings = Object.values(IssueCategory).filter(
      (category) => CategorySeverity[category] === IssueSeverity.WARNING
    );
    expect(warnings).toEqual([IssueCategory.MISSING_SPEC]);
  });

  it("formats messages with labels", () => {
    expect(formatIssue("PART_REQUIRED", { product: Products.PSU })).toMatch(/is required/);
    expect(formatIssue("PSU_TOO_LONG", { length: 180, maxLength: 160 })).toBe(
      "The PSU length (180mm) exceeds the case's PSU length support (160mm)."
    );
    expect(
      formatIssue("SPEC_MISSING", {
        product: Products.MAIN,
        info: Infos.MAIN_SPEC,
        attribute: "socket",
      })
    ).toMatch(/Socket is not specified/);
  });

  describe("filters", () => {
    const issues = [
      make({
        code: "PART_REQUIRED",
        category: IssueCategory.MISSING_PART,
        severity: IssueSeverity.ERROR,
        products: [Products.PSU],
      }),
      make({
        code: "CPU_SOCKET_MISMATCH",
        category: IssueCategory.INCOMPATIBLE,
        severity: IssueSeverity.ERROR,
        products: [Products.CPU, Products.MAIN],
        parts: ["cpu-1", "mb-1"],
      }),
      make({
        code: "PSU_TOO_LONG",
        category: IssueCategory.SIZE_NOT_FIT,
        severity: IssueSeverity.ERROR,
        products: [Products.PSU, Products.CASE],
        parts: ["psu-1", "case-1"],
      }),
      make({ products: [Products.MAIN], parts: ["mb-1"] }),
    ];

    it("filters from general (severity) to specific (code)", () => {
      expect(filterIssues(issues, { severity: IssueSeverity.ERROR })).toHaveLength(3);
      expect(
        filterIssues(issues, {
          category: [IssueCategory.INCOMPATIBLE, IssueCategory.SIZE_NOT_FIT],
        }).map((issue) => issue.code)
      ).toEqual(["CPU_SOCKET_MISMATCH", "PSU_TOO_LONG"]);
      expect(filterIssues(issues, { code: "PSU_TOO_LONG" })).toHaveLength(1);
    });

    it("filters by product and part", () => {
      expect(filterIssues(issues, { product: Products.PSU })).toHaveLength(2);
      expect(filterIssues(issues, { part: "mb-1" })).toHaveLength(2);
      expect(filterIssues(issues, { part: "mb-1", severity: IssueSeverity.ERROR })).toHaveLength(1);
    });

    it("groups by category", () => {
      const groups = groupIssuesByCategory(issues);
      expect(Object.keys(groups)).toEqual([
        IssueCategory.MISSING_PART,
        IssueCategory.INCOMPATIBLE,
        IssueCategory.SIZE_NOT_FIT,
        IssueCategory.MISSING_SPEC,
      ]);
    });

    it("summarizes the build status", () => {
      expect(summarizeIssues([])).toEqual({ status: "compatible", errors: 0, warnings: 0 });
      expect(summarizeIssues([issues[3]])).toEqual({
        status: "incomplete",
        errors: 0,
        warnings: 1,
      });
      expect(summarizeIssues(issues)).toEqual({ status: "incompatible", errors: 3, warnings: 1 });
    });
  });
});

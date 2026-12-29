import { BuildIssue, IssueCategory, IssueSeverity } from "@pc-builder/shared/build/issue";
import { Infos, Products } from "@pc-builder/shared/part";
import { describe, expect, it } from "vitest";

import { splitIssues } from "./status";

const missingCpu: BuildIssue = {
  code: "PART_REQUIRED",
  category: IssueCategory.MISSING_PART,
  severity: IssueSeverity.ERROR,
  params: { product: Products.CPU },
  products: [Products.CPU],
  parts: [],
  rule: "required",
  message: "CPU required",
};

const socketMismatch: BuildIssue = {
  code: "CPU_SOCKET_MISMATCH",
  category: IssueCategory.INCOMPATIBLE,
  severity: IssueSeverity.ERROR,
  params: { cpuSocket: "AM5", mainboardSocket: "AM4" },
  products: [Products.CPU, Products.MAIN],
  parts: ["cpu-1", "main-1"],
  rule: "socket",
  message: "Socket mismatch",
};

const missingSpec: BuildIssue = {
  code: "SPEC_MISSING",
  category: IssueCategory.MISSING_SPEC,
  severity: IssueSeverity.WARNING,
  params: { product: Products.CPU, info: Infos.CPU_SPEC },
  products: [Products.CPU],
  parts: ["cpu-1"],
  rule: "spec",
  message: "Spec missing",
};

describe("splitIssues", () => {
  it("separates missing parts and counts only the remaining errors and warnings", () => {
    expect(splitIssues([missingCpu, socketMismatch, missingSpec])).toEqual({
      missing: [missingCpu],
      others: [socketMismatch, missingSpec],
      errors: 1,
      warnings: 1,
    });
  });

  it("reports zero errors and warnings when only parts are missing", () => {
    expect(splitIssues([missingCpu])).toEqual({
      missing: [missingCpu],
      others: [],
      errors: 0,
      warnings: 0,
    });
  });

  it("handles an empty issue list", () => {
    expect(splitIssues([])).toEqual({
      missing: [],
      others: [],
      errors: 0,
      warnings: 0,
    });
  });
});

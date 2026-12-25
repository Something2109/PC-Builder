import Build from "@pc-builder/shared/build";
import { BuildIssue, IssueCategory, IssueSeverity } from "@pc-builder/shared/build/issue";
import { Products } from "@pc-builder/shared/part";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import BuildResultList, { CategoryOrder } from "./Result";

const validation = vi.hoisted(() => ({
  value: {
    result: { issues: [] } as Build.Result,
    validated: false,
    error: undefined as string | undefined,
  },
}));

vi.mock("@/features/build/hooks/Validation", () => ({
  useValidation: () => validation.value,
}));

vi.mock("@/features/build/hooks/BuildContext", () => ({
  useBuildContext: () => ({
    details: {
      [Products.CPU]: { id: "cpu-1", name: "Ryzen 7" },
      [Products.MAIN]: { id: "mb-1", name: "B650 Board" },
    },
  }),
}));

const issue = (overrides: Partial<BuildIssue>) =>
  ({
    params: {},
    products: [],
    parts: [],
    rule: "rule",
    message: "",
    ...overrides,
  }) as BuildIssue;

const socketMismatch = issue({
  code: "CPU_SOCKET_MISMATCH",
  category: IssueCategory.INCOMPATIBLE,
  severity: IssueSeverity.ERROR,
  params: { cpuSocket: "AM5", mainboardSocket: "LGA1700" },
  parts: ["cpu-1", "mb-1"],
});

const missingSpec = issue({
  code: "SPEC_MISSING",
  category: IssueCategory.MISSING_SPEC,
  severity: IssueSeverity.WARNING,
  params: { product: Products.CPU, info: "cpu_spec", attribute: "socket" } as never,
  parts: ["cpu-1"],
});

function show(issues: BuildIssue[], state: Partial<typeof validation.value> = {}) {
  validation.value = { result: { issues }, validated: true, error: undefined, ...state };
  render(<BuildResultList />);
}

describe("BuildResultList", () => {
  beforeEach(() => {
    validation.value = { result: { issues: [] }, validated: false, error: undefined };
  });

  it("explains the automatic check before the first validation", () => {
    show([], { validated: false });

    expect(screen.getByText(/compatibility is checked automatically/)).toBeInTheDocument();
  });

  it("shows the request error instead of the result", () => {
    show([socketMismatch], { error: "Cannot reach the server." });

    expect(screen.getByRole("alert")).toHaveTextContent("Cannot reach the server.");
    expect(screen.queryByText(/Issue/)).not.toBeInTheDocument();
  });

  it("shows a compatible build", () => {
    show([]);

    expect(screen.getByText("Fully Compatible!")).toBeInTheDocument();
    expect(screen.getByText(/All active compatibility checks passed/)).toBeInTheDocument();
  });

  it("shows a build with only missing information as free of conflicts but incomplete", () => {
    show([missingSpec]);

    expect(screen.getByText("No Conflicts Found")).toBeInTheDocument();
    expect(screen.getByText(/part information is missing/)).toBeInTheDocument();
    expect(screen.getByText("Missing part information (1)")).toBeInTheDocument();
  });

  it("groups the errors by category with the part names", () => {
    show([socketMismatch, missingSpec]);

    expect(screen.getByText("1 Issue Found")).toBeInTheDocument();
    expect(screen.getByText("Incompatible parts (1)")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Ryzen 7, B650 Board: The CPU AM5 socket does not match the mainboard LGA1700 socket."
      )
    ).toBeInTheDocument();
    // The warnings are still listed under the errors.
    expect(screen.getByText("Missing part information (1)")).toBeInTheDocument();
  });

  it("lists the parts still to choose apart from the conflicts", () => {
    const missingPart = issue({
      code: "PART_REQUIRED",
      category: IssueCategory.MISSING_PART,
      severity: IssueSeverity.ERROR,
      params: { product: Products.PSU },
      products: [Products.PSU],
    });

    show([socketMismatch, missingPart]);

    const headings = screen.getAllByText(/\(\d+\)$/).map((element) => element.textContent);
    expect(headings).toEqual(["Incompatible parts (1)", "Still to choose (1)"]);
    expect(screen.getByText("1 Issue Found")).toBeInTheDocument();
  });

  it("has a place for every category except the parts still to choose", () => {
    const shown = Object.values(IssueCategory).filter(
      (category) => category !== IssueCategory.MISSING_PART
    );
    expect([...CategoryOrder].sort()).toEqual(shown.sort());
  });
});

import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import CaseFanSupportDisplay from "./CaseFanSupport";

describe("CaseFanSupportDisplay", () => {
  it("groups supported fan sizes by case side with rowspan", () => {
    render(
      <CaseFanSupportDisplay
        defaultValue={[
          { case_side: "Front", form_factor: "120", count: 3 },
          { case_side: "Front", form_factor: "140", count: 2 },
          { case_side: "Rear", form_factor: "120", count: 1 },
        ]}
      />
    );

    expect(screen.getByText("Case Side")).toBeInTheDocument();
    expect(screen.getByText("Form Factor")).toBeInTheDocument();
    expect(screen.getByText("Fan Count")).toBeInTheDocument();

    const rows = screen.getAllByRole("row");
    expect(rows).toHaveLength(4);

    const frontCell = screen.getByRole("cell", { name: "Front" });
    expect(frontCell).toHaveAttribute("rowspan", "2");
    expect(within(rows[1]).getByText("120")).toBeInTheDocument();
    expect(within(rows[1]).getByText("3")).toBeInTheDocument();
    expect(within(rows[2]).getByText("140")).toBeInTheDocument();
    expect(within(rows[2]).getByText("2")).toBeInTheDocument();

    const rearCell = screen.getByRole("cell", { name: "Rear" });
    expect(rearCell).toHaveAttribute("rowspan", "1");
    expect(within(rows[3]).getByText("120")).toBeInTheDocument();
    expect(within(rows[3]).getByText("1")).toBeInTheDocument();
  });
});

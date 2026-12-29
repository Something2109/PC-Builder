import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import CaseHardDriveSupportDisplay from "./CaseHardDriveSupport";

describe("CaseHardDriveSupportDisplay", () => {
  it("groups supported drive sizes by place with rowspan", () => {
    render(
      <CaseHardDriveSupportDisplay
        defaultValue={[
          { place: "Drive Bay", form_factor: "3.5", count: 2 },
          { place: "Drive Bay", form_factor: "2.5", count: 4 },
          { place: "Side", form_factor: "2.5", count: 1 },
        ]}
      />
    );

    expect(screen.getByText("Drive Place")).toBeInTheDocument();
    expect(screen.getByText("Form Factor")).toBeInTheDocument();
    expect(screen.getByText("Drive Count")).toBeInTheDocument();

    const rows = screen.getAllByRole("row");
    expect(rows).toHaveLength(4);

    expect(screen.getByRole("cell", { name: "Drive Bay" })).toHaveAttribute("rowspan", "2");
    expect(within(rows[1]).getByText("3.5")).toBeInTheDocument();
    expect(within(rows[1]).getByText("2")).toBeInTheDocument();
    expect(within(rows[2]).getByText("2.5")).toBeInTheDocument();
    expect(within(rows[2]).getByText("4")).toBeInTheDocument();

    expect(screen.getByRole("cell", { name: "Side" })).toHaveAttribute("rowspan", "1");
    expect(within(rows[3]).getByText("2.5")).toBeInTheDocument();
    expect(within(rows[3]).getByText("1")).toBeInTheDocument();
  });
});

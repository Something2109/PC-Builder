import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import CaseRadiatorSupportDisplay from "./CaseRadiatorSupport";

describe("CaseRadiatorSupportDisplay", () => {
  it("groups radiator sizes by case side joined with commas", () => {
    render(
      <CaseRadiatorSupportDisplay
        defaultValue={[
          { case_side: "Top", form_factor: "240" },
          { case_side: "Top", form_factor: "360" },
          { case_side: "Rear", form_factor: "120" },
        ]}
      />
    );

    expect(screen.getByText("Case Side")).toBeInTheDocument();
    expect(screen.getByText("Radiator Support")).toBeInTheDocument();

    const rows = screen.getAllByRole("row");
    expect(rows).toHaveLength(3);
    expect(within(rows[1]).getByText("Top")).toBeInTheDocument();
    expect(within(rows[1]).getByText("240, 360")).toBeInTheDocument();
    expect(within(rows[2]).getByText("Rear")).toBeInTheDocument();
    expect(within(rows[2]).getByText("120")).toBeInTheDocument();
  });
});

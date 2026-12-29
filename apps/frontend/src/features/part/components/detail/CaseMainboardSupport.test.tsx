import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import CaseMainboardSupportTable from "./CaseMainboardSupport";

describe("CaseMainboardSupportTable", () => {
  it("lists supported mainboard form factors joined by commas", () => {
    render(
      <CaseMainboardSupportTable
        defaultValue={[
          { form_factor: "ATX" },
          { form_factor: "microATX" },
          { form_factor: "Mini-ITX" },
        ]}
      />
    );

    expect(screen.getByText("Mainboard Support")).toBeInTheDocument();
    expect(screen.getByText("ATX, microATX, Mini-ITX")).toBeInTheDocument();
  });
});

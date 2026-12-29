import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import CasePSUSupportTable from "./CasePSUSupport";

describe("CasePSUSupportTable", () => {
  it("lists supported PSU form factors joined by commas", () => {
    render(
      <CasePSUSupportTable defaultValue={[{ psu_support: "ATX PS/2" }, { psu_support: "SFX-L" }]} />
    );

    expect(screen.getByText("PSU Support")).toBeInTheDocument();
    expect(screen.getByText("ATX PS/2, SFX-L")).toBeInTheDocument();
  });
});

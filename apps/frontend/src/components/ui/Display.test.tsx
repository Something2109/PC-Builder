import { FrequencyUnits } from "@pc-builder/shared/Units";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { SuffixDisplay, UnitDisplay } from "./Display";

describe("SuffixDisplay", () => {
  it("formats a value with a non-breaking space before the suffix", () => {
    const { container } = render(<SuffixDisplay suffix="W">{65}</SuffixDisplay>);
    expect(container.textContent).toBe("65\u00a0W");
  });

  it("renders nothing for empty, null, or undefined values", () => {
    const { container: c1 } = render(<SuffixDisplay suffix="W">{null}</SuffixDisplay>);
    const { container: c2 } = render(<SuffixDisplay suffix="W">{undefined}</SuffixDisplay>);
    const { container: c3 } = render(<SuffixDisplay suffix="W">{""}</SuffixDisplay>);
    expect(c1).toBeEmptyDOMElement();
    expect(c2).toBeEmptyDOMElement();
    expect(c3).toBeEmptyDOMElement();
  });

  it("renders 0 without the suffix", () => {
    const { container } = render(<SuffixDisplay suffix="W">{0}</SuffixDisplay>);
    expect(container.textContent).toBe("0");
  });
});

describe("UnitDisplay", () => {
  it("renders nothing when defaultValue is missing or 0", () => {
    const { container: c1 } = render(
      <UnitDisplay Unit={FrequencyUnits} defaultUnit="GHz" defaultValue={null} />
    );
    const { container: c2 } = render(
      <UnitDisplay Unit={FrequencyUnits} defaultUnit="GHz" defaultValue={0} />
    );
    expect(c1).toBeEmptyDOMElement();
    expect(c2).toBeEmptyDOMElement();
  });

  it("converts the displayed value when the user changes the unit", async () => {
    const user = userEvent.setup();
    render(
      <UnitDisplay
        Unit={FrequencyUnits}
        defaultUnit="GHz"
        defaultValue={2}
        displayUnit={["MHz", "GHz"]}
      />
    );

    expect(screen.getByText("2")).toBeInTheDocument();
    const select = screen.getByRole("combobox", { name: "Unit Change" });
    expect(select).toHaveTextContent("GHz");

    await user.click(select);
    await user.click(screen.getByRole("option", { name: "MHz" }));
    expect(screen.getByText("2000")).toBeInTheDocument();
  });

  it("disables the unit selector when only one unit is available", () => {
    render(
      <UnitDisplay
        Unit={FrequencyUnits}
        defaultUnit="GHz"
        defaultValue={3.5}
        displayUnit={["GHz"]}
      />
    );

    expect(screen.getByRole("combobox", { name: "Unit Change" })).toBeDisabled();
  });
});

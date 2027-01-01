import { FrequencyUnits } from "@pc-builder/shared/Units";
import { createSuffix, createUnit } from "@pc-builder/shared/utils";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { z } from "zod";

import { DynamicFieldDisplay } from "./DynamicFieldDisplay";

describe("DynamicFieldDisplay", () => {
  it("renders a dash when value is null or undefined", () => {
    const { rerender } = render(<DynamicFieldDisplay schema={z.string()} value={null} />);
    expect(screen.getByText("-")).toBeInTheDocument();

    rerender(<DynamicFieldDisplay schema={z.number()} value={undefined} />);
    expect(screen.getByText("-")).toBeInTheDocument();
  });

  it("renders unit values and converts when the user changes the unit", async () => {
    const user = userEvent.setup();
    render(<DynamicFieldDisplay schema={createUnit(FrequencyUnits, "GHz")} value={3.5} />);

    expect(screen.getByText("3.5")).toBeInTheDocument();
    await user.click(screen.getByRole("combobox", { name: "Unit Change" }));
    await user.click(screen.getByRole("option", { name: "MHz" }));

    expect(screen.getByText("3500")).toBeInTheDocument();
  });

  it("renders suffix values, plain numbers, strings, and enums", () => {
    const { rerender } = render(<DynamicFieldDisplay schema={createSuffix("W")} value={120} />);
    expect(screen.getByText("120 W")).toBeInTheDocument();

    rerender(<DynamicFieldDisplay schema={z.number()} value={16} />);
    expect(screen.getByText("16")).toBeInTheDocument();

    rerender(<DynamicFieldDisplay schema={z.enum(["ATX", "SFX"])} value="ATX" />);
    expect(screen.getByText("ATX")).toBeInTheDocument();

    rerender(<DynamicFieldDisplay schema={z.string()} value="Copper" />);
    expect(screen.getByText("Copper")).toBeInTheDocument();
  });

  it("renders Yes or No for boolean values", () => {
    const { rerender } = render(<DynamicFieldDisplay schema={z.boolean()} value={true} />);
    expect(screen.getByText("Yes")).toBeInTheDocument();

    rerender(<DynamicFieldDisplay schema={z.boolean()} value={false} />);
    expect(screen.getByText("No")).toBeInTheDocument();
  });
});

import type { FormOptions } from "@/type/form";

import { FrequencyUnits } from "@pc-builder/shared/Units";
import { createSuffix, createUnit } from "@pc-builder/shared/utils";
import { useForm } from "@tanstack/react-form";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { z } from "zod";

import { DynamicField } from "./DynamicField";

function renderField(defaultValue: unknown, schema: z.ZodTypeAny, label: string) {
  function Form() {
    const options: FormOptions<{ value: unknown }> = {
      defaultValues: { value: defaultValue },
    };
    const form = useForm(options);
    return (
      <form.Field name="value">
        {(field) => (
          <>
            <DynamicField field={field} schema={schema} label={label} />
            <output data-testid="val">{String(field.state.value)}</output>
          </>
        )}
      </form.Field>
    );
  }
  return render(<Form />);
}

describe("DynamicField", () => {
  it("renders a unit input for schemas with unit metadata", async () => {
    const user = userEvent.setup();
    renderField(3.5, createUnit(FrequencyUnits, "GHz"), "Base Frequency");

    const input = screen.getByPlaceholderText("Base Frequency");
    expect(input).toHaveDisplayValue("3.5 GHz");

    await user.clear(input);
    await user.type(input, "4500 MHz");
    expect(screen.getByTestId("val")).toHaveTextContent("4.5");
  });

  it("renders a suffix input for schemas with suffix metadata", async () => {
    const user = userEvent.setup();
    renderField(65, createSuffix("W"), "TDP");

    const input = screen.getByPlaceholderText("TDP");
    expect(input).toHaveDisplayValue("65");
    expect(screen.getByText("W")).toBeInTheDocument();

    await user.clear(input);
    await user.type(input, "120");
    expect(screen.getByTestId("val")).toHaveTextContent("120");
  });

  it("renders a number input for plain number schemas", async () => {
    const user = userEvent.setup();
    renderField(8, z.number(), "Cores");

    const input = screen.getByPlaceholderText("Cores");
    await user.clear(input);
    await user.type(input, "16");
    expect(screen.getByTestId("val")).toHaveTextContent("16");
  });

  it("renders an optional select with a None option for nullable enum schemas", async () => {
    const user = userEvent.setup();
    renderField(null, z.enum(["AM4", "AM5"]).nullable(), "Socket");

    await user.click(screen.getByRole("combobox", { name: "Socket" }));
    await user.click(screen.getByRole("option", { name: "AM5" }));
    expect(screen.getByTestId("val")).toHaveTextContent("AM5");

    await user.click(screen.getByRole("combobox", { name: "Socket" }));
    await user.click(screen.getByRole("option", { name: "None" }));
    expect(screen.getByTestId("val")).toHaveTextContent("null");
  });

  it("marks enum select required without a None option for required enum schemas", async () => {
    const user = userEvent.setup();
    renderField("AM4", z.enum(["AM4", "AM5"]), "Socket");

    await user.click(screen.getByRole("combobox", { name: "Socket" }));
    expect(screen.queryByRole("option", { name: "None" })).not.toBeInTheDocument();
    expect(screen.getByRole("option", { name: "AM5" })).toBeInTheDocument();
  });

  it("renders a checkbox for boolean schemas", async () => {
    const user = userEvent.setup();
    renderField(false, z.boolean(), "Unlocked");

    const checkbox = screen.getByRole("checkbox");
    expect(checkbox).not.toBeChecked();

    await user.click(checkbox);
    expect(checkbox).toBeChecked();
    expect(screen.getByTestId("val")).toHaveTextContent("true");
  });

  it("renders a text input for string schemas and turns empty text into null", async () => {
    const user = userEvent.setup();
    renderField("Zen 4", z.string(), "Architecture");

    const input = screen.getByPlaceholderText("Architecture");
    expect(input).toHaveValue("Zen 4");

    await user.clear(input);
    expect(screen.getByTestId("val")).toHaveTextContent("null");

    await user.type(input, "Zen 5");
    expect(screen.getByTestId("val")).toHaveTextContent("Zen 5");
  });
});

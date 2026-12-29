import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ChoiceInput, MultipleChoiceInput } from "./ChoiceInput";

describe("ChoiceInput", () => {
  it("associates the label text with a checkbox or radio input", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <>
        <ChoiceInput type="checkbox" name="brand" value="AMD" onChange={onChange} />
        <ChoiceInput type="radio" name="socket" value="AM5" />
      </>
    );

    const checkbox = screen.getByRole("checkbox", { name: "AMD" });
    const radio = screen.getByRole("radio", { name: "AM5" });

    expect(checkbox).not.toBeChecked();
    await user.click(checkbox);
    expect(checkbox).toBeChecked();
    expect(onChange).toHaveBeenCalledTimes(1);

    await user.click(radio);
    expect(radio).toBeChecked();
  });
});

describe("MultipleChoiceInput", () => {
  it("renders all choices and pre-checks those in defaultValue", () => {
    render(
      <MultipleChoiceInput
        name="features"
        value={["Wi-Fi", "Bluetooth", "PCIe 5.0"]}
        defaultValue={["Wi-Fi", "PCIe 5.0"]}
      />
    );

    expect(screen.getByRole("checkbox", { name: "Wi-Fi" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Bluetooth" })).not.toBeChecked();
    expect(screen.getByRole("checkbox", { name: "PCIe 5.0" })).toBeChecked();
  });
});

import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { FormInputsEditor } from "./FormInputsEditor";

describe("FormInputsEditor", () => {
  it("renders string and object values and renames keys while preserving values", () => {
    const onChange = vi.fn();
    render(
      <FormInputsEditor value={{ Brand: "ASUS", Meta: { tier: "pro" } }} onChange={onChange} />
    );

    expect(screen.getByDisplayValue("ASUS")).toBeInTheDocument();
    expect(
      screen.getByDisplayValue(JSON.stringify({ tier: "pro" }, null, 2), {
        normalizer: (str) => str,
      })
    ).toBeInTheDocument();

    fireEvent.change(screen.getByDisplayValue("Brand"), { target: { value: "Maker" } });
    expect(onChange).toHaveBeenCalledWith({ Maker: "ASUS", Meta: { tier: "pro" } });
  });

  it("parses valid JSON objects or arrays and keeps invalid JSON as a raw string", () => {
    const onChange = vi.fn();
    render(<FormInputsEditor value={{ Specs: "plain" }} onChange={onChange} />);

    const textarea = screen.getByDisplayValue("plain");
    fireEvent.change(textarea, { target: { value: '{"cores": 8}' } });
    expect(onChange).toHaveBeenLastCalledWith({ Specs: { cores: 8 } });

    fireEvent.change(textarea, { target: { value: "[1, 2]" } });
    expect(onChange).toHaveBeenLastCalledWith({ Specs: [1, 2] });

    fireEvent.change(textarea, { target: { value: "{bad" } });
    expect(onChange).toHaveBeenLastCalledWith({ Specs: "{bad" });
  });

  it("deletes fields and adds unique keys for new fields", async () => {
    const onChange = vi.fn();
    const { rerender } = render(<FormInputsEditor value={{ Brand: "ASUS" }} onChange={onChange} />);

    await userEvent.click(screen.getByRole("button", { name: "Delete Field" }));
    expect(onChange).toHaveBeenLastCalledWith({});

    await userEvent.click(screen.getByRole("button", { name: "Add Custom Scraped Field" }));
    expect(onChange).toHaveBeenLastCalledWith({ Brand: "ASUS", "": "" });

    rerender(<FormInputsEditor value={{ Brand: "ASUS", "": "" }} onChange={onChange} />);
    await userEvent.click(screen.getByRole("button", { name: "Add Custom Scraped Field" }));
    expect(onChange).toHaveBeenLastCalledWith({ Brand: "ASUS", "": "", new_field_1: "" });
  });
});

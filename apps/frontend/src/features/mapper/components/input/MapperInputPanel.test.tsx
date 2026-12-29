import { Products } from "@pc-builder/shared/part";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SAMPLE_TEMPLATES } from "../../constants";
import MapperInputPanel from "./MapperInputPanel";

describe("MapperInputPanel", () => {
  it("loads templates per product type and resets after edits", async () => {
    const onSubmit = vi.fn();
    render(<MapperInputPanel onSubmit={onSubmit} loading={false} error={null} />);

    expect(screen.getByDisplayValue("Z790 AORUS XTREME X ICE")).toBeInTheDocument();

    await userEvent.selectOptions(screen.getByRole("combobox"), Products.CPU);
    const [modelInput] = screen.getAllByDisplayValue("Intel Core i9-14900K");
    await userEvent.clear(modelInput);
    await userEvent.type(modelInput, "Custom CPU");

    await userEvent.click(screen.getByRole("button", { name: "Reset to Template" }));
    expect(screen.getAllByDisplayValue("Intel Core i9-14900K")).toHaveLength(2);

    await userEvent.type(screen.getByPlaceholderText("e.g. Gigabyte"), "AMD");
    await userEvent.click(screen.getByRole("button", { name: /Run Mapping Test/ }));

    expect(onSubmit).toHaveBeenCalledExactlyOnceWith({
      productType: Products.CPU,
      fallbackBrand: "AMD",
      jsonInput: JSON.stringify(SAMPLE_TEMPLATES[Products.CPU], null, 2),
    });
  });

  it("blocks switching back to Form Inputs and submitting while JSON is invalid", async () => {
    const onSubmit = vi.fn();
    render(<MapperInputPanel onSubmit={onSubmit} loading={false} error={null} />);

    await userEvent.click(screen.getByRole("button", { name: "Raw JSON" }));
    const editor = screen.getByPlaceholderText("Paste raw spec JSON here...");

    fireEvent.change(editor, { target: { value: "{ invalid json" } });
    expect(screen.getByText(/JSON Parse Warning:/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Form Inputs" }));
    expect(screen.getByPlaceholderText("Paste raw spec JSON here...")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /Run Mapping Test/ }));
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.change(editor, { target: { value: '{"Brand":"ASUS"}' } });
    expect(screen.queryByText(/JSON Parse Warning:/)).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Form Inputs" }));
    expect(screen.getByDisplayValue("ASUS")).toBeInTheDocument();
  });

  it("shows external errors and disables submit while loading", () => {
    render(<MapperInputPanel onSubmit={vi.fn()} loading error="Server error" />);

    expect(screen.getByText("Server error")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Run Mapping Test/ })).toBeDisabled();
  });
});

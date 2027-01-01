import { Mapping, Products } from "@pc-builder/shared/part";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { AddAliasForm } from "./AddAliasForm";

describe("AddAliasForm", () => {
  it("defaults to basic info with the info select disabled", () => {
    render(<AddAliasForm onSubmit={vi.fn()} onCancel={vi.fn()} isPending={false} />);

    expect(screen.getByRole("heading", { name: "Add New Alias Mapping" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Register Alias" })).toBeInTheDocument();

    const [productSelect, infoSelect, attributeSelect] = screen.getAllByRole("combobox");
    expect(productSelect).toHaveValue("basic");
    expect(infoSelect).toBeDisabled();
    expect(attributeSelect).toHaveValue("product_name");
  });

  it("enables info and updates attributes when switching to a part and back to basic", async () => {
    render(<AddAliasForm onSubmit={vi.fn()} onCancel={vi.fn()} isPending={false} />);

    const [productSelect, infoSelect, attributeSelect] = screen.getAllByRole("combobox");
    const firstCpuInfo = Mapping.Info[Products.CPU][0];

    await userEvent.selectOptions(productSelect, Products.CPU);
    expect(infoSelect).toBeEnabled();
    expect(infoSelect).toHaveValue(firstCpuInfo);

    await userEvent.selectOptions(productSelect, "basic");
    expect(infoSelect).toBeDisabled();
    expect(attributeSelect).toHaveValue("product_name");
  });

  it("trims the alias on submit and ignores whitespace-only input", async () => {
    const onSubmit = vi.fn();
    render(<AddAliasForm onSubmit={onSubmit} onCancel={vi.fn()} isPending={false} />);

    const aliasInput = screen.getByPlaceholderText("e.g. usbports");
    await userEvent.type(aliasInput, "   ");
    await userEvent.click(screen.getByRole("button", { name: "Register Alias" }));
    expect(onSubmit).not.toHaveBeenCalled();

    await userEvent.clear(aliasInput);
    await userEvent.type(aliasInput, "  usb_ports  ");
    await userEvent.click(screen.getByRole("button", { name: "Register Alias" }));
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith({
      product: "basic",
      info: "",
      attribute: "product_name",
      alias: "usb_ports",
    });
  });

  it("shows edit mode labels, disables submit when pending, and cancels on click", async () => {
    const onCancel = vi.fn();
    render(
      <AddAliasForm
        onSubmit={vi.fn()}
        onCancel={onCancel}
        isPending
        initialValue={{
          id: 42,
          product: "basic",
          info: "",
          attribute: "brand",
          alias: "maker",
        }}
      />
    );

    expect(screen.getByRole("heading", { name: "Edit Custom Alias Mapping" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save Changes" })).toBeDisabled();
    expect(screen.getByPlaceholderText("e.g. usbports")).toHaveValue("maker");

    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});

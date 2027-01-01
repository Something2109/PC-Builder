import { InternalConnectors } from "@pc-builder/shared/interface";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import MainboardStorageConnector from "./MainboardStorageConnector";

describe("MainboardStorageConnector", () => {
  it("adds a storage connector, hides it from options, edits count, and submits", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(<MainboardStorageConnector pending={false} defaultValue={[]} onSubmit={onSubmit} />);

    await user.click(screen.getByRole("combobox", { name: "Form Factor" }));
    await user.click(screen.getByRole("option", { name: "M.2 PCIe" }));
    await user.click(screen.getByRole("button", { name: "Add" }));

    const row = screen.getByText("M.2 PCIe", { selector: "label" }).closest("tr")!;
    const countInput = within(row).getByRole("spinbutton");
    await user.clear(countInput);
    await user.type(countInput, "3");

    await user.click(screen.getByRole("combobox", { name: "Form Factor" }));
    expect(screen.queryByRole("option", { name: "M.2 PCIe" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith([{ form_factor: "M.2 PCIe", count: 3 }])
    );
  });

  it("hides the add row when every option is added and shows it again after deleting one", async () => {
    const user = userEvent.setup();
    const allStorage = InternalConnectors.Storage.Options.map((form_factor) => ({
      form_factor,
      count: 1,
    }));

    render(
      <MainboardStorageConnector pending={false} defaultValue={allStorage} onSubmit={vi.fn()} />
    );

    expect(screen.queryByRole("button", { name: "Add" })).not.toBeInTheDocument();

    const row = screen.getByText("SATA").closest("tr")!;
    await user.click(within(row).getByRole("button", { name: "x" }));

    expect(screen.getByRole("button", { name: "Add" })).toBeInTheDocument();
  });
});

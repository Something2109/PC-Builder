import { InternalConnectors } from "@pc-builder/shared/interface";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import MainboardPowerConnector from "./MainboardPowerConnector";

describe("MainboardPowerConnector", () => {
  it("adds a connector, removes it from remaining choices, edits count, and submits", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(<MainboardPowerConnector pending={false} defaultValue={[]} onSubmit={onSubmit} />);

    const select = screen.getByRole("combobox", { name: "Type" });
    await user.click(select);
    await user.click(screen.getByRole("option", { name: "ATX Main 20 + 4 pin" }));
    await user.click(screen.getByRole("button", { name: "Add" }));

    const row = screen.getByText("ATX Main 20 + 4 pin", { selector: "label" }).closest("tr")!;
    const countInput = within(row).getByRole("spinbutton");
    await user.clear(countInput);
    await user.type(countInput, "1");

    // Added connector is no longer offered in the add dropdown.
    await user.click(screen.getByRole("combobox", { name: "Type" }));
    expect(screen.queryByRole("option", { name: "ATX Main 20 + 4 pin" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith([{ type: "ATX Main 20 + 4 pin", count: 1 }])
    );
  });

  it("removes a connector row and restores it to the dropdown", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const allConnectors = InternalConnectors.Power.Mainboard.options.map((type) => ({
      type,
      count: 1,
    }));

    render(
      <MainboardPowerConnector pending={false} defaultValue={allConnectors} onSubmit={onSubmit} />
    );

    expect(screen.queryByRole("button", { name: "Add" })).not.toBeInTheDocument();

    const row = screen.getByText("PCIe 6 pin").closest("tr")!;
    await user.click(within(row).getByRole("button", { name: "x" }));

    expect(screen.queryByText("PCIe 6 pin", { selector: "label" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith(allConnectors.filter((c) => c.type !== "PCIe 6 pin"))
    );
  });
});

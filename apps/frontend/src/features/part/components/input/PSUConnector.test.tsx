import { InternalConnectors } from "@pc-builder/shared/interface";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import PSUConnector from "./PSUConnector";

describe("PSUConnector", () => {
  it("adds a connector immediately on selection, edits count, and submits", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(<PSUConnector pending={false} defaultValue={[]} onSubmit={onSubmit} />);

    await user.click(screen.getByRole("combobox", { name: "Add:" }));
    await user.click(screen.getByRole("option", { name: "12VHPWR" }));

    const row = screen.getByText("12VHPWR").closest("tr")!;
    const countInput = within(row).getByRole("spinbutton");
    await user.clear(countInput);
    await user.type(countInput, "2");

    await user.click(screen.getByRole("combobox", { name: "Add:" }));
    expect(screen.queryByRole("option", { name: "12VHPWR" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith([{ type: "12VHPWR", count: 2 }]));
  });

  it("hides the add select when all options are used and restores it after deletion", async () => {
    const user = userEvent.setup();
    const allConnectors = InternalConnectors.Power.Options.map((type) => ({ type, count: 1 }));

    render(<PSUConnector pending={false} defaultValue={allConnectors} onSubmit={vi.fn()} />);

    expect(screen.queryByRole("combobox", { name: "Add:" })).not.toBeInTheDocument();

    const row = screen.getByText("SATA").closest("tr")!;
    await user.click(within(row).getByRole("button", { name: "x" }));

    expect(screen.getByRole("combobox", { name: "Add:" })).toBeInTheDocument();
  });
});

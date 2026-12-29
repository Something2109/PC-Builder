import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import PartExternalPorts from "./PartExternalPorts";

describe("PartExternalPorts", () => {
  it("selects a port subtype from grouped options, adds it, edits count, and submits", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(<PartExternalPorts pending={false} defaultValue={[]} onSubmit={onSubmit} />);

    await user.click(screen.getByRole("combobox", { name: "Type" }));
    await user.click(screen.getByRole("option", { name: "USB" }));

    await user.click(screen.getByRole("combobox", { name: "Generation" }));
    await user.click(screen.getByRole("option", { name: "3.1" }));
    await user.click(screen.getByRole("combobox", { name: "Connector" }));
    await user.click(screen.getByRole("option", { name: "Type-C" }));

    await user.click(screen.getByRole("button", { name: "Add" }));

    const row = screen.getByDisplayValue("USB 3.1 Type-C").closest("tr")!;
    expect(within(row).getByRole("cell", { name: "Peripheral" })).toBeInTheDocument();

    const countInput = within(row).getByRole("spinbutton");
    await user.clear(countInput);
    await user.type(countInput, "2");

    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith([
        { type: "Peripheral", name: "USB 3.1 Type-C", count: 2 },
      ])
    );
  });

  it("displays existing ports grouped by type and deletes a row", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(
      <PartExternalPorts
        pending={false}
        defaultValue={[
          { type: "Network", name: "2.5G RJ45 LAN Ethernet", count: 1 },
          { type: "Display", name: "DisplayPort 1.4", count: 1 },
        ]}
        onSubmit={onSubmit}
      />
    );

    expect(screen.getByDisplayValue("2.5G RJ45 LAN Ethernet")).toBeInTheDocument();
    expect(screen.getByDisplayValue("DisplayPort 1.4")).toBeInTheDocument();

    const row = screen.getByDisplayValue("2.5G RJ45 LAN Ethernet").closest("tr")!;
    await user.click(within(row).getByRole("button", { name: "x" }));

    expect(screen.queryByDisplayValue("2.5G RJ45 LAN Ethernet")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith([
        { type: "Display", name: "DisplayPort 1.4", count: 1 },
      ])
    );
  });
});

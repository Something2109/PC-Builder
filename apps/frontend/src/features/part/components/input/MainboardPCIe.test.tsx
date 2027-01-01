import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import MainboardPCIe from "./MainboardPCIe";

describe("MainboardPCIe", () => {
  it("adds a PCIe slot under the selected controller, updates its count, and submits", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(<MainboardPCIe pending={false} defaultValue={[]} onSubmit={onSubmit} />);

    // Add rows exist in controller order: CPU (0), Chipset (1), Unknown (2).
    const versionInputs = screen.getAllByRole("spinbutton");
    const widthSelects = screen.getAllByRole("combobox", { name: "Lane Width" });
    const addButtons = screen.getAllByRole("button", { name: "Add" });

    await user.clear(versionInputs[1]);
    await user.type(versionInputs[1], "4");
    await user.click(widthSelects[1]);
    await user.click(screen.getByRole("option", { name: "x4" }));
    await user.click(addButtons[1]);

    const addedWidth = screen.getAllByDisplayValue("x4").find((el) => el.tagName === "INPUT")!;
    const row = addedWidth.closest("tr")!;
    expect(within(row).getByDisplayValue("4")).toBeInTheDocument();

    const countInput = within(row).getByRole("spinbutton");
    await user.clear(countInput);
    await user.type(countInput, "2");

    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith([
        { controller: "Chipset", version: 4, width: "x4", count: 2 },
      ])
    );
  });

  it("displays existing PCIe slots and removes a row on delete", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(
      <MainboardPCIe
        pending={false}
        defaultValue={[{ controller: "CPU", version: 5, width: "x16", count: 1 }]}
        onSubmit={onSubmit}
      />
    );

    const row = screen
      .getAllByDisplayValue("x16")
      .find((el) => el.tagName === "INPUT")!
      .closest("tr")!;
    expect(within(row).getByDisplayValue("5")).toBeInTheDocument();

    await user.click(within(row).getByRole("button", { name: "x" }));
    expect(
      screen.queryAllByDisplayValue("x16").filter((el) => el.tagName === "INPUT")
    ).toHaveLength(0);

    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith([]));
  });
});

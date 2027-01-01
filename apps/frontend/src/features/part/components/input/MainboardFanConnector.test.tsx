import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import MainboardFanConnector from "./MainboardFanConnector";

describe("MainboardFanConnector", () => {
  it("adds a fan connector, updates its count, and submits", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(<MainboardFanConnector pending={false} defaultValue={[]} onSubmit={onSubmit} />);

    await user.click(screen.getByRole("combobox", { name: "Type" }));
    await user.click(screen.getByRole("option", { name: "Chassis" }));

    await user.click(screen.getByRole("combobox", { name: "Connector" }));
    await user.click(screen.getByRole("option", { name: "4 pin" }));

    await user.click(screen.getByRole("button", { name: "Add" }));

    const row = screen
      .getAllByDisplayValue("Chassis")
      .find((el) => el.tagName === "INPUT")!
      .closest("tr")!;
    expect(within(row).getByDisplayValue("4 pin")).toBeInTheDocument();

    const countInput = within(row).getByRole("spinbutton");
    await user.clear(countInput);
    await user.type(countInput, "4");

    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith([{ type: "Chassis", connector: "4 pin", count: 4 }])
    );
  });

  it("removes an existing fan connector row", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(
      <MainboardFanConnector
        pending={false}
        defaultValue={[{ type: "CPU", connector: "4 pin", count: 1 }]}
        onSubmit={onSubmit}
      />
    );

    const row = screen
      .getAllByDisplayValue("CPU")
      .find((el) => el.tagName === "INPUT")!
      .closest("tr")!;
    await user.click(within(row).getByRole("button", { name: "x" }));

    expect(
      screen.queryAllByDisplayValue("CPU").filter((el) => el.tagName === "INPUT")
    ).toHaveLength(0);

    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith([]));
  });
});

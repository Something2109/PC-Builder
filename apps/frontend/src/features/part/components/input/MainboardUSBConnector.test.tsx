import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import MainboardUSBConnector from "./MainboardUSBConnector";

describe("MainboardUSBConnector", () => {
  it("adds a USB connector, edits its count, and submits", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(<MainboardUSBConnector pending={false} defaultValue={[]} onSubmit={onSubmit} />);

    await user.click(screen.getByRole("combobox", { name: "Generation" }));
    await user.click(screen.getByRole("option", { name: "3.2" }));

    await user.click(screen.getByRole("combobox", { name: "Connector" }));
    await user.click(screen.getByRole("option", { name: "Type-C" }));

    await user.click(screen.getByRole("button", { name: "Add" }));

    const row = screen
      .getAllByDisplayValue("3.2")
      .find((el) => el.tagName === "INPUT")!
      .closest("tr")!;
    expect(within(row).getByDisplayValue("Type-C")).toBeInTheDocument();

    const countInput = within(row).getByRole("spinbutton");
    await user.clear(countInput);
    await user.type(countInput, "2");

    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith([{ generation: "3.2", connector: "Type-C", count: 2 }])
    );
  });

  it("removes an existing USB connector row", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(
      <MainboardUSBConnector
        pending={false}
        defaultValue={[{ generation: "2.0", connector: "Type-A", count: 2 }]}
        onSubmit={onSubmit}
      />
    );

    const row = screen
      .getAllByDisplayValue("2.0")
      .find((el) => el.tagName === "INPUT")!
      .closest("tr")!;
    await user.click(within(row).getByRole("button", { name: "x" }));

    expect(
      screen.queryAllByDisplayValue("2.0").filter((el) => el.tagName === "INPUT")
    ).toHaveLength(0);

    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith([]));
  });
});

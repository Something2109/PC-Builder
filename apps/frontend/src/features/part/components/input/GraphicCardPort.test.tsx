import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import GraphicCardPort from "./GraphicCardPort";

describe("GraphicCardPort", () => {
  it("displays existing ports grouped by type", () => {
    render(
      <GraphicCardPort
        pending={false}
        defaultValue={[
          { type: "HDMI", name: "HDMI 2.1 Type A, Standard", count: 1 },
          { type: "DisplayPort", name: "DisplayPort 1.4a", count: 3 },
        ]}
        onSubmit={vi.fn()}
      />
    );

    expect(screen.getByDisplayValue("HDMI 2.1 Type A, Standard")).toBeInTheDocument();
    expect(screen.getByDisplayValue("1")).toBeInTheDocument();
    expect(screen.getByDisplayValue("DisplayPort 1.4a")).toBeInTheDocument();
    expect(screen.getByDisplayValue("3")).toBeInTheDocument();
  });

  it("switches port subtype fields, adds a new port, edits its count, and submits", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(<GraphicCardPort pending={false} defaultValue={[]} onSubmit={onSubmit} />);

    await user.click(screen.getByRole("combobox", { name: "Type" }));
    await user.click(screen.getByRole("option", { name: "DisplayPort" }));

    await user.click(screen.getByRole("combobox", { name: "Version" }));
    await user.click(screen.getByRole("option", { name: "1.4" }));

    await user.click(screen.getByRole("button", { name: "Add" }));

    const addedName = screen.getByDisplayValue("DisplayPort 1.4");
    const row = addedName.closest("tr")!;
    const countInput = within(row).getByRole("spinbutton");

    await user.clear(countInput);
    await user.type(countInput, "2");

    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith([
        { type: "DisplayPort", name: "DisplayPort 1.4", count: 2 },
      ])
    );
  });

  it("removes a port row when clicking delete", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(
      <GraphicCardPort
        pending={false}
        defaultValue={[{ type: "HDMI", name: "HDMI 2.1 Type A, Standard", count: 1 }]}
        onSubmit={onSubmit}
      />
    );

    const row = screen.getByDisplayValue("HDMI 2.1 Type A, Standard").closest("tr")!;
    await user.click(within(row).getByRole("button", { name: "x" }));

    expect(screen.queryByDisplayValue("HDMI 2.1 Type A, Standard")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith([]));
  });
});

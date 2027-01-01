import { InternalConnectors } from "@pc-builder/shared/interface";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import CPUMemoryForm from "./CPUMemory";

describe("CPUMemoryForm", () => {
  it("shows existing memory rows and lets the user add an unused type and submit", async () => {
    const onSubmit = vi.fn();
    render(
      <CPUMemoryForm
        pending={false}
        defaultValue={[
          {
            type: "DDR5",
            speed: 5600,
            capacity: 192,
            channel_count: 2,
            bandwidth: 89.6,
          },
        ]}
        onSubmit={onSubmit}
      />
    );

    expect(screen.getByText("DDR5")).toBeInTheDocument();
    expect(screen.getByDisplayValue("5600 MT/s")).toBeInTheDocument();
    expect(screen.getByDisplayValue("192 GB")).toBeInTheDocument();
    expect(screen.getByDisplayValue("2")).toBeInTheDocument();
    expect(screen.getByDisplayValue("89.6 GB/s")).toBeInTheDocument();

    const typeSelect = screen.getByRole("combobox", { name: "Memory Type" });
    await userEvent.click(typeSelect);
    expect(screen.queryByRole("option", { name: "DDR5" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("option", { name: "DDR4" }));

    await userEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(screen.getByText("DDR4", { selector: "label" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith([
        {
          type: "DDR5",
          speed: 5600,
          capacity: 192,
          channel_count: 2,
          bandwidth: 89.6,
        },
        {
          type: "DDR4",
          speed: 0,
          capacity: 0,
          channel_count: 0,
          bandwidth: 0,
        },
      ])
    );
  });

  it("removes a row when its delete button is clicked", async () => {
    const onSubmit = vi.fn();
    render(
      <CPUMemoryForm
        pending={false}
        defaultValue={[
          {
            type: "DDR5",
            speed: 5600,
            capacity: 192,
            channel_count: 2,
            bandwidth: 89.6,
          },
        ]}
        onSubmit={onSubmit}
      />
    );

    await userEvent.click(screen.getByRole("button", { name: "x" }));
    expect(screen.queryByText("DDR5", { selector: "label" })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith([]));
  });

  it("hides the add row when every memory type is already added", () => {
    render(
      <CPUMemoryForm
        pending={false}
        defaultValue={InternalConnectors.RAM.options.map((type) => ({
          type,
          speed: 0,
          capacity: 0,
          channel_count: 0,
          bandwidth: 0,
        }))}
        onSubmit={() => {}}
      />
    );

    expect(screen.queryByRole("button", { name: "Add" })).not.toBeInTheDocument();
  });
});

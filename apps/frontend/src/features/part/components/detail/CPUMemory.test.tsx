import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import CPUMemoryTable from "./CPUMemory";

describe("CPUMemoryTable", () => {
  it("shows the headers and formatted memory rows", () => {
    render(
      <CPUMemoryTable
        defaultValue={[
          {
            type: "DDR5",
            speed: 5600,
            capacity: 192,
            channel_count: 2,
            bandwidth: 89.6,
          },
          {
            type: "DDR4",
            speed: 3200,
            capacity: null,
            channel_count: null,
            bandwidth: null,
          },
        ]}
      />
    );

    expect(screen.getByText("Memory Type")).toBeInTheDocument();
    expect(screen.getByText("Memory Speed")).toBeInTheDocument();
    expect(screen.getByText("Memory Capacity")).toBeInTheDocument();
    expect(screen.getByText("Memory Channel")).toBeInTheDocument();
    expect(screen.getByText("Memory Bandwidth")).toBeInTheDocument();

    expect(screen.getByText("DDR5")).toBeInTheDocument();
    expect(screen.getByText("5600")).toBeInTheDocument();
    expect(screen.getByText("192")).toBeInTheDocument();
    expect(screen.getByText(/2\s+channel\(s\)/)).toBeInTheDocument();
    expect(screen.getByText("89.6")).toBeInTheDocument();

    expect(screen.getByText("DDR4")).toBeInTheDocument();
    expect(screen.getByText("3200")).toBeInTheDocument();
  });

  it("converts a unit value when the user picks another unit", async () => {
    render(
      <CPUMemoryTable
        defaultValue={[
          {
            type: "DDR5",
            speed: 5000,
            capacity: 1024,
            channel_count: 2,
            bandwidth: 80,
          },
        ]}
      />
    );

    const unitSelects = screen.getAllByRole("combobox", { name: "Unit Change" });
    await userEvent.click(unitSelects[0]);
    await userEvent.click(screen.getByRole("option", { name: "GT/s" }));
    expect(screen.getByText("5")).toBeInTheDocument();

    await userEvent.click(unitSelects[1]);
    await userEvent.click(screen.getByRole("option", { name: "TB" }));
    expect(screen.getByText("1")).toBeInTheDocument();
  });
});

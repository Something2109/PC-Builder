import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import MainboardPCIeDisplay from "./MainboardPCIe";

describe("MainboardPCIeDisplay", () => {
  it("groups PCIe slots by controller in CPU, Chipset, Unknown order with rowspan", () => {
    render(
      <MainboardPCIeDisplay
        defaultValue={[
          { controller: "Chipset", version: 4, width: "x4", count: 2 },
          { controller: "CPU", version: 5, width: "x16", count: 1 },
          { controller: "CPU", version: 4, width: "x4", count: 1 },
          { controller: "Unknown", version: 3, width: "x1", count: 1 },
        ]}
      />
    );

    expect(screen.getByText("Controller")).toBeInTheDocument();
    expect(screen.getByText(/Version\s+Lane Width/)).toBeInTheDocument();
    expect(screen.getByText("Count")).toBeInTheDocument();

    const rows = screen.getAllByRole("row");
    expect(rows).toHaveLength(5);

    expect(within(rows[1]).getByRole("cell", { name: "CPU" })).toHaveAttribute("rowspan", "2");
    expect(within(rows[1]).getByText("PCIe 5 x16")).toBeInTheDocument();
    expect(within(rows[1]).getByText("1")).toBeInTheDocument();

    expect(within(rows[2]).getByText("PCIe 4 x4")).toBeInTheDocument();
    expect(within(rows[2]).getByText("1")).toBeInTheDocument();

    expect(within(rows[3]).getByRole("cell", { name: "Chipset" })).toHaveAttribute("rowspan", "1");
    expect(within(rows[3]).getByText("PCIe 4 x4")).toBeInTheDocument();
    expect(within(rows[3]).getByText("2")).toBeInTheDocument();

    expect(within(rows[4]).getByRole("cell", { name: "Unknown" })).toHaveAttribute("rowspan", "1");
    expect(within(rows[4]).getByText("PCIe 3 x1")).toBeInTheDocument();
    expect(within(rows[4]).getByText("1")).toBeInTheDocument();
  });
});

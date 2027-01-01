import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import PartExternalPortTable from "./PartExternalPorts";

describe("PartExternalPortTable", () => {
  it("groups external ports by category in standard order with rowspan", () => {
    render(
      <PartExternalPortTable
        defaultValue={[
          { type: "Display", name: "HDMI 2.1 Type A, Standard", count: 1 },
          { type: "Peripheral", name: "USB 3.2 Type-C", count: 2 },
          { type: "Peripheral", name: "USB 3.0 Type-A", count: 4 },
          { type: "Network", name: "2.5G RJ45 LAN Ethernet", count: 1 },
        ]}
      />
    );

    expect(screen.getByText("Type")).toBeInTheDocument();
    expect(screen.getByText("Name")).toBeInTheDocument();
    expect(screen.getByText("Count")).toBeInTheDocument();

    const rows = screen.getAllByRole("row");
    expect(rows).toHaveLength(5);

    expect(within(rows[1]).getByRole("cell", { name: "Network" })).toHaveAttribute("rowspan", "1");
    expect(within(rows[1]).getByText("2.5G RJ45 LAN Ethernet")).toBeInTheDocument();
    expect(within(rows[1]).getByText("1")).toBeInTheDocument();

    expect(within(rows[2]).getByRole("cell", { name: "Peripheral" })).toHaveAttribute(
      "rowspan",
      "2"
    );
    expect(within(rows[2]).getByText("USB 3.2 Type-C")).toBeInTheDocument();
    expect(within(rows[2]).getByText("2")).toBeInTheDocument();

    expect(within(rows[3]).getByText("USB 3.0 Type-A")).toBeInTheDocument();
    expect(within(rows[3]).getByText("4")).toBeInTheDocument();

    expect(within(rows[4]).getByRole("cell", { name: "Display" })).toHaveAttribute("rowspan", "1");
    expect(within(rows[4]).getByText("HDMI 2.1 Type A, Standard")).toBeInTheDocument();
    expect(within(rows[4]).getByText("1")).toBeInTheDocument();
  });
});

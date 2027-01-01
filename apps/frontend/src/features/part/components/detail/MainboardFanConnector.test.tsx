import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import MainboardFanConnectorTable from "./MainboardFanConnector";

describe("MainboardFanConnectorTable", () => {
  it("lists each fan header type, connector, and count", () => {
    render(
      <MainboardFanConnectorTable
        defaultValue={[
          { type: "CPU", connector: "4 pin", count: 1 },
          { type: "Chassis", connector: "4 pin", count: 4 },
        ]}
      />
    );

    expect(screen.getByText("Type")).toBeInTheDocument();
    expect(screen.getByText("Connector")).toBeInTheDocument();
    expect(screen.getByText("Count")).toBeInTheDocument();

    const rows = screen.getAllByRole("row");
    expect(within(rows[1]).getByText("CPU")).toBeInTheDocument();
    expect(within(rows[1]).getByText("4 pin")).toBeInTheDocument();
    expect(within(rows[1]).getByText("1")).toBeInTheDocument();

    expect(within(rows[2]).getByText("Chassis")).toBeInTheDocument();
    expect(within(rows[2]).getByText("4 pin")).toBeInTheDocument();
    expect(within(rows[2]).getByText("4")).toBeInTheDocument();
  });
});

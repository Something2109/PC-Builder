import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import PSUConnectorTable from "./PSUConnector";

describe("PSUConnectorTable", () => {
  it("lists each PSU connector type and count", () => {
    render(
      <PSUConnectorTable
        defaultValue={[
          { type: "ATX Main 20 + 4 pin", count: 1 },
          { type: "12VHPWR", count: 1 },
          { type: "SATA", count: 8 },
        ]}
      />
    );

    expect(screen.getByText("Type")).toBeInTheDocument();
    expect(screen.getByText("Count")).toBeInTheDocument();

    const rows = screen.getAllByRole("row");
    expect(within(rows[1]).getByText("ATX Main 20 + 4 pin")).toBeInTheDocument();
    expect(within(rows[1]).getByText("1")).toBeInTheDocument();
    expect(within(rows[2]).getByText("12VHPWR")).toBeInTheDocument();
    expect(within(rows[2]).getByText("1")).toBeInTheDocument();
    expect(within(rows[3]).getByText("SATA")).toBeInTheDocument();
    expect(within(rows[3]).getByText("8")).toBeInTheDocument();
  });
});

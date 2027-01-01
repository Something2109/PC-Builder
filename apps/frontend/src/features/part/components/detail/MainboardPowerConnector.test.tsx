import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import MainboardPowerConnectorTable from "./MainboardPowerConnector";

describe("MainboardPowerConnectorTable", () => {
  it("lists each mainboard power connector and its count", () => {
    render(
      <MainboardPowerConnectorTable
        defaultValue={[
          { type: "ATX Main 20 + 4 pin", count: 1 },
          { type: "ATX 12V 4 + 4 pin", count: 2 },
        ]}
      />
    );

    expect(screen.getByText("Type")).toBeInTheDocument();
    expect(screen.getByText("Count")).toBeInTheDocument();

    const rows = screen.getAllByRole("row");
    expect(within(rows[1]).getByText("ATX Main 20 + 4 pin")).toBeInTheDocument();
    expect(within(rows[1]).getByText("1")).toBeInTheDocument();
    expect(within(rows[2]).getByText("ATX 12V 4 + 4 pin")).toBeInTheDocument();
    expect(within(rows[2]).getByText("2")).toBeInTheDocument();
  });
});

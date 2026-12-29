import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import MainboardUSBConnectorTable from "./MainboardUSBConnector";

describe("MainboardUSBConnectorTable", () => {
  it("formats each USB generation and connector with its count", () => {
    render(
      <MainboardUSBConnectorTable
        defaultValue={[
          { generation: "3.2", connector: "Type-C", count: 1 },
          { generation: "2.0", connector: "Type-A", count: 4 },
        ]}
      />
    );

    const rows = screen.getAllByRole("row");
    expect(rows).toHaveLength(2);
    expect(within(rows[0]).getByText("USB 3.2 Type-C")).toBeInTheDocument();
    expect(within(rows[0]).getByText("1")).toBeInTheDocument();
    expect(within(rows[1]).getByText("USB 2.0 Type-A")).toBeInTheDocument();
    expect(within(rows[1]).getByText("4")).toBeInTheDocument();
  });
});

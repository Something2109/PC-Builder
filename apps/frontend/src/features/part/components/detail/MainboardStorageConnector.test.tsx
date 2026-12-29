import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import MainboardStorageConnectorTable from "./MainboardStorageConnector";

describe("MainboardStorageConnectorTable", () => {
  it("lists each storage connector form factor and count", () => {
    render(
      <MainboardStorageConnectorTable
        defaultValue={[
          { form_factor: "M.2 PCIe", count: 3 },
          { form_factor: "SATA", count: 6 },
        ]}
      />
    );

    expect(screen.getByText("Form Factor")).toBeInTheDocument();
    expect(screen.getByText("Count")).toBeInTheDocument();

    const rows = screen.getAllByRole("row");
    expect(within(rows[1]).getByText("M.2 PCIe")).toBeInTheDocument();
    expect(within(rows[1]).getByText("3")).toBeInTheDocument();
    expect(within(rows[2]).getByText("SATA")).toBeInTheDocument();
    expect(within(rows[2]).getByText("6")).toBeInTheDocument();
  });
});

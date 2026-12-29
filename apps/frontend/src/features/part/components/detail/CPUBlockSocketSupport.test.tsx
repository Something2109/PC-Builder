import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import CPUBlockSocketSupportTable from "./CPUBlockSocketSupport";

describe("CPUBlockSocketSupportTable", () => {
  it("lists all supported sockets joined by commas", () => {
    render(
      <CPUBlockSocketSupportTable defaultValue={[{ socket: "AM5" }, { socket: "LGA1700" }]} />
    );

    expect(screen.getByRole("cell", { name: "Socket Support" })).toBeInTheDocument();
    const rows = screen.getAllByRole("row");
    expect(within(rows[1]).getByText("AM5, LGA1700")).toBeInTheDocument();
  });

  it("shows an empty cell when there are no sockets", () => {
    render(<CPUBlockSocketSupportTable defaultValue={[]} />);

    const cells = screen.getAllByRole("cell");
    expect(cells[cells.length - 1]).toHaveTextContent("");
  });
});

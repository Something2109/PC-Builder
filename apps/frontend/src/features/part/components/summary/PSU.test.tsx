import * as PSU from "@pc-builder/shared/part/product/PSU";
import { ColumnDef, flexRender, getCoreRowModel, useReactTable } from "@tanstack/react-table";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import columns from "./PSU";

function renderColumns(data: PSU.Summary[], cols: ColumnDef<PSU.Summary>[] = columns) {
  function TableView() {
    const table = useReactTable({ data, columns: cols, getCoreRowModel: getCoreRowModel() });
    return (
      <table>
        <thead>
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id}>
              {group.headers.map((header) => (
                <th key={header.id}>
                  {flexRender(header.column.columnDef.header, header.getContext())}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => (
            <tr key={row.id}>
              {row.getVisibleCells().map((cell) => (
                <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    );
  }
  return render(<TableView />);
}

describe("PSU summary columns", () => {
  it("renders headers and formatted PSU specs", () => {
    renderColumns([
      {
        wattage: 850,
        efficiency: "80 PLUS Gold",
        form_factor: "ATX PS/2",
        modular: "Full-Modular",
      },
    ]);

    expect(screen.getByRole("columnheader", { name: "Wattage" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Efficiency" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Form Factor" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Modular" })).toBeInTheDocument();
    expect(screen.getByText("850 W")).toBeInTheDocument();
    expect(screen.getByText("80 PLUS Gold")).toBeInTheDocument();
    expect(screen.getByText("ATX PS/2")).toBeInTheDocument();
    expect(screen.getByText("Full-Modular")).toBeInTheDocument();
  });

  it("omits missing values", () => {
    renderColumns([{}]);

    expect(screen.queryByText(/W$/)).not.toBeInTheDocument();
  });
});

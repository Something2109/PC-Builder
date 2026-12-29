import * as Mainboard from "@pc-builder/shared/part/product/Mainboard";
import { ColumnDef, flexRender, getCoreRowModel, useReactTable } from "@tanstack/react-table";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import columns from "./Mainboard";

function renderColumns(data: Mainboard.Summary[], cols: ColumnDef<Mainboard.Summary>[] = columns) {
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

describe("Mainboard summary columns", () => {
  it("renders headers and mainboard values", () => {
    renderColumns([
      {
        form_factor: "ATX",
        socket: "AM5",
        ram_form_factor: "DIMM",
        ram_interface: "DDR5",
      },
    ]);

    expect(screen.getByRole("columnheader", { name: "Form Factor" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Socket" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "RAM Form Factor" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "RAM Interface" })).toBeInTheDocument();
    expect(screen.getByText("ATX")).toBeInTheDocument();
    expect(screen.getByText("AM5")).toBeInTheDocument();
    expect(screen.getByText("DIMM")).toBeInTheDocument();
    expect(screen.getByText("DDR5")).toBeInTheDocument();
  });

  it("omits missing values", () => {
    renderColumns([{}]);

    expect(screen.queryByText(/Socket:/)).not.toBeInTheDocument();
  });
});

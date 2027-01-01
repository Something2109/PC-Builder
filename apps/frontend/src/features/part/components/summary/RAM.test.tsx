import * as RAM from "@pc-builder/shared/part/product/RAM";
import { ColumnDef, flexRender, getCoreRowModel, useReactTable } from "@tanstack/react-table";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import columns from "./RAM";

function renderColumns(data: RAM.Summary[], cols: ColumnDef<RAM.Summary>[] = columns) {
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

describe("RAM summary columns", () => {
  it("renders headers and unit-formatted RAM specs", () => {
    renderColumns([
      {
        speed: 6000,
        capacity: 32,
        form_factor: "DIMM",
        interface: "DDR5",
      },
    ]);

    expect(screen.getByRole("columnheader", { name: "Speed" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Capacity" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Form Factor" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Interface" })).toBeInTheDocument();
    expect(screen.getByText("6000 MT/s")).toBeInTheDocument();
    expect(screen.getByText("32 GB")).toBeInTheDocument();
    expect(screen.getByText("DIMM")).toBeInTheDocument();
    expect(screen.getByText("DDR5")).toBeInTheDocument();
  });

  it("omits missing values", () => {
    renderColumns([{}]);

    expect(screen.queryByText(/MT\/s|GB/)).not.toBeInTheDocument();
  });
});

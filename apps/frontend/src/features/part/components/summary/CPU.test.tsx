import * as CPU from "@pc-builder/shared/part/product/CPU";
import { ColumnDef, flexRender, getCoreRowModel, useReactTable } from "@tanstack/react-table";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import columns from "./CPU";

function renderColumns(data: CPU.Summary[], cols: ColumnDef<CPU.Summary>[] = columns) {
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

describe("CPU summary columns", () => {
  it("renders headers and unit-formatted CPU specs", () => {
    renderColumns([
      {
        socket: "AM5",
        total_cores: 8,
        total_threads: 16,
        base_frequency: 3.5,
        turbo_frequency: 5.1,
        tdp: 65,
      },
    ]);

    expect(screen.getByRole("columnheader", { name: "Socket" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Total Cores" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Base Frequency" })).toBeInTheDocument();
    expect(screen.getByText("AM5")).toBeInTheDocument();
    expect(screen.getByText("8")).toBeInTheDocument();
    expect(screen.getByText("16")).toBeInTheDocument();
    expect(screen.getByText("3.5 GHz")).toBeInTheDocument();
    expect(screen.getByText("5.1 GHz")).toBeInTheDocument();
    expect(screen.getByText("65 W")).toBeInTheDocument();
  });

  it("omits missing CPU values", () => {
    renderColumns([{}]);

    expect(screen.queryByText(/GHz/)).not.toBeInTheDocument();
    expect(screen.queryByText(/TDP:/)).not.toBeInTheDocument();
  });
});

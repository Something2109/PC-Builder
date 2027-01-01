import * as GPU from "@pc-builder/shared/part/product/GPU";
import { ColumnDef, flexRender, getCoreRowModel, useReactTable } from "@tanstack/react-table";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import columns from "./GPU";

function renderColumns(data: GPU.Summary[], cols: ColumnDef<GPU.Summary>[] = columns) {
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

describe("GPU summary columns", () => {
  it("renders headers and formatted GPU specs", () => {
    renderColumns([
      {
        core_count: 9728,
        base_frequency: 2205,
        boost_frequency: 2505,
        memory_size: 16,
        tdp: 320,
      },
    ]);

    expect(screen.getByRole("columnheader", { name: "Core Count" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Base Frequency" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Boost Frequency" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Memory Size" })).toBeInTheDocument();
    expect(screen.getByText("9728")).toBeInTheDocument();
    expect(screen.getByText("2205 MHz")).toBeInTheDocument();
    expect(screen.getByText("2505 MHz")).toBeInTheDocument();
    expect(screen.getByText("16 GB")).toBeInTheDocument();
    expect(screen.getByText("320 W")).toBeInTheDocument();
  });

  it("omits missing values", () => {
    renderColumns([{}]);

    expect(screen.queryByText(/MHz|GB/)).not.toBeInTheDocument();
  });
});

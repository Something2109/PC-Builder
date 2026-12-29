import * as CPUBlock from "@pc-builder/shared/part/product/CPUBlock";
import { ColumnDef, flexRender, getCoreRowModel, useReactTable } from "@tanstack/react-table";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import columns from "./CPUBlock";

function renderColumns(data: CPUBlock.Summary[], cols: ColumnDef<CPUBlock.Summary>[] = columns) {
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

describe("CPUBlock summary columns", () => {
  it("renders headers, joined sockets, and plate material", () => {
    renderColumns([{ socket: ["AM5", "LGA1700"], plate: "Nickel-Plated Copper" }]);

    expect(screen.getByRole("columnheader", { name: "Socket" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Plate" })).toBeInTheDocument();
    expect(screen.getByText("AM5, LGA1700")).toBeInTheDocument();
    expect(screen.getByText("Nickel-Plated Copper")).toBeInTheDocument();
  });

  it("omits empty socket lists", () => {
    renderColumns([{ socket: [] }]);

    expect(screen.queryByText(/Socket:/)).not.toBeInTheDocument();
  });
});

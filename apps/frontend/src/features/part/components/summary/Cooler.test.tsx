import * as Cooler from "@pc-builder/shared/part/product/Cooler";
import { ColumnDef, flexRender, getCoreRowModel, useReactTable } from "@tanstack/react-table";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import columns from "./Cooler";

function renderColumns(data: Cooler.Summary[], cols: ColumnDef<Cooler.Summary>[] = columns) {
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

describe("Cooler summary columns", () => {
  it("renders headers, joined sockets, plate, and height in mm", () => {
    renderColumns([{ socket: ["AM5", "LGA1700"], cpu_plate: "Copper", height: 155 }]);

    expect(screen.getByRole("columnheader", { name: "Socket" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "CPU Plate" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Height" })).toBeInTheDocument();
    expect(screen.getByText("AM5, LGA1700")).toBeInTheDocument();
    expect(screen.getByText("Copper")).toBeInTheDocument();
    expect(screen.getByText("155 mm")).toBeInTheDocument();
  });

  it("omits missing values and empty socket lists", () => {
    renderColumns([{ socket: [] }]);

    expect(screen.queryByText(/mm/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Socket:/)).not.toBeInTheDocument();
  });
});

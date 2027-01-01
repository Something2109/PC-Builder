import * as Accessory from "@pc-builder/shared/part/product/Accessory";
import { ColumnDef, flexRender, getCoreRowModel, useReactTable } from "@tanstack/react-table";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import columns from "./Accessory";

function renderColumns(data: Accessory.Summary[], cols: ColumnDef<Accessory.Summary>[] = columns) {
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

describe("Accessory summary columns", () => {
  it("renders headers and accessory values", () => {
    renderColumns([{ type: "Wi-Fi Card", interface: "PCIe 3.0 x4" }]);

    expect(screen.getByRole("columnheader", { name: "Type" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Interface" })).toBeInTheDocument();
    expect(screen.getByText("Wi-Fi Card")).toBeInTheDocument();
    expect(screen.getByText("PCIe 3.0 x4")).toBeInTheDocument();
  });

  it("omits missing values", () => {
    renderColumns([{}]);

    expect(screen.queryByText(/Type:/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Interface:/)).not.toBeInTheDocument();
  });
});

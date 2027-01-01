import * as SSD from "@pc-builder/shared/part/product/SSD";
import { ColumnDef, flexRender, getCoreRowModel, useReactTable } from "@tanstack/react-table";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import columns from "./SSD";

function renderColumns(data: SSD.Summary[], cols: ColumnDef<SSD.Summary>[] = columns) {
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

describe("SSD summary columns", () => {
  it("renders headers and unit-formatted SSD specs", () => {
    renderColumns([
      {
        capacity: 1000,
        read_speed: 7450,
        write_speed: 6900,
        form_factor: "M.2 2280",
        interface: "M.2 PCIe",
      },
    ]);

    expect(screen.getByRole("columnheader", { name: "Capacity" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Read Speed" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Write Speed" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Form Factor" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Interface" })).toBeInTheDocument();
    expect(screen.getByText("1000 GB")).toBeInTheDocument();
    expect(screen.getByText("7450 MB/s")).toBeInTheDocument();
    expect(screen.getByText("6900 MB/s")).toBeInTheDocument();
    expect(screen.getByText("M.2 2280")).toBeInTheDocument();
    expect(screen.getByText("M.2 PCIe")).toBeInTheDocument();
  });

  it("omits missing values", () => {
    renderColumns([{}]);

    expect(screen.queryByText(/GB|MB\/s/)).not.toBeInTheDocument();
  });
});

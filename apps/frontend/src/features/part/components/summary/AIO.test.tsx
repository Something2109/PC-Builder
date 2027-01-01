import * as AIO from "@pc-builder/shared/part/product/AIO";
import { ColumnDef, flexRender, getCoreRowModel, useReactTable } from "@tanstack/react-table";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import columns from "./AIO";

function renderColumns(data: AIO.Summary[], cols: ColumnDef<AIO.Summary>[] = columns) {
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

describe("AIO summary columns", () => {
  it("renders headers and formatted AIO summary values", () => {
    renderColumns([{ form_factor: "360", socket: ["AM5", "LGA1700"], cpu_plate: "Copper" }]);

    expect(screen.getByRole("columnheader", { name: "Form Factor" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Socket" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "CPU Plate" })).toBeInTheDocument();
    expect(screen.getByText("360")).toBeInTheDocument();
    expect(screen.getByText("AM5, LGA1700")).toBeInTheDocument();
    expect(screen.getByText("Copper")).toBeInTheDocument();
  });

  it("omits empty socket lists and missing values", () => {
    renderColumns([{ socket: [] }]);

    expect(screen.queryByText("AM5")).not.toBeInTheDocument();
    expect(screen.queryByText(/Socket:/)).not.toBeInTheDocument();
  });
});

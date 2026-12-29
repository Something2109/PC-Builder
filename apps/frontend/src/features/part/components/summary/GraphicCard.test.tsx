import * as GraphicCard from "@pc-builder/shared/part/product/GraphicCard";
import { ColumnDef, flexRender, getCoreRowModel, useReactTable } from "@tanstack/react-table";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import columns from "./GraphicCard";

function renderColumns(
  data: GraphicCard.Summary[],
  cols: ColumnDef<GraphicCard.Summary>[] = columns
) {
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

describe("GraphicCard summary columns", () => {
  it("renders headers and formatted graphic card specs", () => {
    renderColumns([
      {
        length: 304,
        base_frequency: 2205,
        boost_frequency: 2505,
        minimum_psu: 750,
      },
    ]);

    expect(screen.getByRole("columnheader", { name: "Length" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Base Frequency" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Boost Frequency" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Minimum PSU" })).toBeInTheDocument();
    expect(screen.getByText("304 mm")).toBeInTheDocument();
    expect(screen.getByText("2205 MHz")).toBeInTheDocument();
    expect(screen.getByText("2505 MHz")).toBeInTheDocument();
    expect(screen.getByText("750")).toBeInTheDocument();
  });

  it("omits missing values", () => {
    renderColumns([{}]);

    expect(screen.queryByText(/mm|MHz/)).not.toBeInTheDocument();
  });
});

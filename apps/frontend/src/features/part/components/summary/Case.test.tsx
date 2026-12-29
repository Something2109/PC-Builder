import * as Case from "@pc-builder/shared/part/product/Case";
import { ColumnDef, flexRender, getCoreRowModel, useReactTable } from "@tanstack/react-table";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import columns from "./Case";

function renderColumns(data: Case.Summary[], cols: ColumnDef<Case.Summary>[] = columns) {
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

describe("Case summary columns", () => {
  it("renders headers and comma-joined support lists", () => {
    renderColumns([
      {
        form_factor: "Mid-Tower",
        mainboard_support: ["ATX", "microATX"],
        radiator_support: ["240", "360"],
        psu_support: ["ATX PS/2", "SFX"],
      },
    ]);

    expect(screen.getByRole("columnheader", { name: "Form Factor" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Mainboard Support" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Radiator Support" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "PSU Support" })).toBeInTheDocument();
    expect(screen.getByText("Mid-Tower")).toBeInTheDocument();
    expect(screen.getByText("ATX, microATX")).toBeInTheDocument();
    expect(screen.getByText("240, 360")).toBeInTheDocument();
    expect(screen.getByText("ATX PS/2, SFX")).toBeInTheDocument();
  });

  it("omits empty support arrays", () => {
    renderColumns([{ mainboard_support: [], radiator_support: [], psu_support: [] }]);

    expect(screen.queryByText(/Mainboard Support:/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Radiator Support:/)).not.toBeInTheDocument();
    expect(screen.queryByText(/PSU Support:/)).not.toBeInTheDocument();
  });
});

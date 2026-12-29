import * as Pump from "@pc-builder/shared/part/product/Pump";
import { ColumnDef, flexRender, getCoreRowModel, useReactTable } from "@tanstack/react-table";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import columns from "./Pump";

function renderColumns(data: Pump.Summary[], cols: ColumnDef<Pump.Summary>[] = columns) {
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

describe("Pump summary columns", () => {
  it("renders headers and unit-formatted pump specs", () => {
    renderColumns([
      {
        form_factor: "D5",
        head_pressure: 3.9,
        flow_rate: 1500,
        power_connector: "SATA",
      },
    ]);

    expect(screen.getByRole("columnheader", { name: "Form Factor" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Head Pressure" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Flow Rate" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Power Connector" })).toBeInTheDocument();
    expect(screen.getByText("D5")).toBeInTheDocument();
    expect(screen.getByText("3.9 m")).toBeInTheDocument();
    expect(screen.getByText("1500 L/h")).toBeInTheDocument();
    expect(screen.getByText("SATA")).toBeInTheDocument();
  });

  it("omits missing values", () => {
    renderColumns([{}]);

    expect(screen.queryByText(/L\/h/)).not.toBeInTheDocument();
  });
});

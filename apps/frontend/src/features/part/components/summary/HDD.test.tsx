import * as HDD from "@pc-builder/shared/part/product/HDD";
import { ColumnDef, flexRender, getCoreRowModel, useReactTable } from "@tanstack/react-table";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import columns from "./HDD";

function renderColumns(data: HDD.Summary[], cols: ColumnDef<HDD.Summary>[] = columns) {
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

describe("HDD summary columns", () => {
  it("renders headers and formatted HDD specs", () => {
    renderColumns([
      {
        capacity: 2000,
        form_factor: "3.5",
        // HDD.Summary.interface is typed as InternalConnectors.RAM in shared schema.
        interface: "SATA" as unknown as HDD.Summary["interface"],
        read_speed: 250,
        write_speed: 220,
      },
    ]);

    expect(screen.getByRole("columnheader", { name: "Capacity" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Form Factor" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Interface" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Read Speed" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Write Speed" })).toBeInTheDocument();
    expect(screen.getByText("2000 GB")).toBeInTheDocument();
    expect(screen.getByText("3.5")).toBeInTheDocument();
    expect(screen.getByText("SATA")).toBeInTheDocument();
    expect(screen.getByText("250 MB/s")).toBeInTheDocument();
    expect(screen.getByText("220 MB/s")).toBeInTheDocument();
  });

  it("omits missing values", () => {
    renderColumns([{}]);

    expect(screen.queryByText(/GB|MB\/s/)).not.toBeInTheDocument();
  });
});

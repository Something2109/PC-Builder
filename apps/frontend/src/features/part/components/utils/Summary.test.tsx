import { flexRender, getCoreRowModel, useReactTable } from "@tanstack/react-table";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { GenericSummaryCells } from "./Summary";

type RowData = {
  socket?: string | null;
  cores?: number;
  tags?: string[];
};

const columns = GenericSummaryCells<RowData>(
  {
    socket: ({ value }) => value,
    cores: ({ value }) => value,
    tags: ({ value }) => value?.join(", "),
  },
  {
    socket: "Socket",
    cores: "Total Cores",
    tags: "Tags",
  },
  ["socket", "cores", "tags"]
);

function SummaryView({ data }: { data: RowData[] }) {
  const table = useReactTable({ data, columns, getCoreRowModel: getCoreRowModel() });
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

describe("GenericSummaryCells", () => {
  it("renders headers and cell values for populated attributes", () => {
    render(<SummaryView data={[{ socket: "AM5", cores: 8, tags: ["X3D", "Zen 4"] }]} />);

    expect(screen.getByRole("columnheader", { name: "Socket" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Total Cores" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Tags" })).toBeInTheDocument();
    expect(screen.getByText("AM5")).toBeInTheDocument();
    expect(screen.getByText("8")).toBeInTheDocument();
    expect(screen.getByText("X3D, Zen 4")).toBeInTheDocument();
  });

  it("skips null, undefined, and empty arrays while keeping 0", () => {
    render(<SummaryView data={[{ socket: null, cores: 0, tags: [] }]} />);

    expect(screen.queryByText(/Socket:/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Tags:/)).not.toBeInTheDocument();
    expect(screen.getByText("0")).toBeInTheDocument();
  });
});

import {
  createColumnHelper,
  getCoreRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
} from "@tanstack/react-table";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Link from "next/link";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { DataTable } from "./DataTable";

type Row = { id: string; name: string; price: number };

const columnHelper = createColumnHelper<Row>();

const columns = [
  columnHelper.accessor("name", { header: "Name" }),
  columnHelper.accessor("price", { header: "Price" }),
  columnHelper.display({
    id: "actions",
    header: "Actions",
    cell: () => (
      <div className="flex gap-1">
        <button type="button">Edit</button>
        <Link href="/details">Open</Link>
        <input aria-label="Pick" type="checkbox" />
        <select aria-label="State">
          <option value="on">On</option>
        </select>
      </div>
    ),
  }),
];

function Harness({
  data,
  isLoading,
  loadingMessage,
  emptyMessage,
  onRowClick,
}: {
  data: Row[];
  isLoading?: boolean;
  loadingMessage?: string;
  emptyMessage?: string;
  onRowClick?: (row: Row) => void;
}) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const table = useReactTable({
    data,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <DataTable
      table={table}
      isLoading={isLoading}
      loadingMessage={loadingMessage}
      emptyMessage={emptyMessage}
      onRowClick={onRowClick}
    />
  );
}

describe("DataTable", () => {
  it("shows loading and empty messages with defaults and overrides", () => {
    const { rerender } = render(<Harness data={[]} isLoading />);
    expect(screen.getByText("Loading data...")).toBeInTheDocument();

    rerender(<Harness data={[]} isLoading loadingMessage="Fetching parts" />);
    expect(screen.getByText("Fetching parts")).toBeInTheDocument();

    rerender(<Harness data={[]} />);
    expect(screen.getByText("No records found.")).toBeInTheDocument();

    rerender(<Harness data={[]} emptyMessage="Nothing matched" />);
    expect(screen.getByText("Nothing matched")).toBeInTheDocument();
  });

  it("renders rows and sorts when clicking a sortable column header", async () => {
    const user = userEvent.setup();
    render(
      <Harness
        data={[
          { id: "1", name: "Beta", price: 200 },
          { id: "2", name: "Alpha", price: 100 },
        ]}
      />
    );

    const rowsText = () =>
      screen
        .getAllByRole("row")
        .slice(1)
        .map((row) => within(row).getAllByRole("cell")[0].textContent);

    expect(rowsText()).toEqual(["Beta", "Alpha"]);

    const nameHeader = screen.getByRole("columnheader", { name: /Name/ });
    expect(nameHeader).toHaveTextContent("⇅");

    await user.click(nameHeader);
    expect(nameHeader).toHaveTextContent("▲");
    expect(rowsText()).toEqual(["Alpha", "Beta"]);

    await user.click(nameHeader);
    expect(nameHeader).toHaveTextContent("▼");
    expect(rowsText()).toEqual(["Beta", "Alpha"]);

    // The actions header does not show sort indicators
    expect(screen.getByRole("columnheader", { name: "Actions" })).not.toHaveTextContent(/⇅|▲|▼/);
  });

  it("calls onRowClick for cell clicks but ignores interactive controls inside a row", async () => {
    const user = userEvent.setup();
    const onRowClick = vi.fn();
    const row: Row = { id: "1", name: "Gamma", price: 300 };

    render(<Harness data={[row]} onRowClick={onRowClick} />);

    await user.click(screen.getByRole("button", { name: "Edit" }));
    await user.click(screen.getByRole("checkbox", { name: "Pick" }));
    await user.click(screen.getByRole("combobox", { name: "State" }));
    expect(onRowClick).not.toHaveBeenCalled();

    const link = screen.getByRole("link", { name: "Open" });
    link.addEventListener("click", (e) => e.preventDefault());
    await user.click(link);
    expect(onRowClick).not.toHaveBeenCalled();

    await user.click(screen.getByRole("cell", { name: "Gamma" }));
    expect(onRowClick).toHaveBeenCalledExactlyOnceWith(row);
  });
});

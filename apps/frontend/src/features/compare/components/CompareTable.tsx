"use client";

import Part, { Products } from "@pc-builder/shared/part";
import { ColumnDef } from "@tanstack/react-table";

import PricedTable from "@/features/retail/components/PricedTable";

import { useCompare } from "../hooks/useCompare";
import { MAX_COMPARED } from "../utils/address";

function CompareCheckbox({ part }: { part: Part.Summary }) {
  const { has, full, toggle } = useCompare(part.part);
  const checked = has(part.id);
  const disabled = full && !checked;

  return (
    <label
      title={disabled ? `You can compare ${MAX_COMPARED} parts at most` : undefined}
      className={`flex min-h-11 w-fit items-center gap-2 lg:min-w-11 lg:justify-center ${
        disabled ? "cursor-not-allowed text-muted" : "cursor-pointer"
      }`}
    >
      <input
        type="checkbox"
        aria-label={`Compare ${part.name}`}
        checked={checked}
        disabled={disabled}
        onChange={() => toggle(part)}
        className="size-5 accent-accent"
      />
      <span className="lg:hidden">Compare</span>
    </label>
  );
}

// Made once: a new column would replace the checkboxes, and lose the focus.
const compareColumn: ColumnDef<Part.Summary> = {
  id: "compare",
  header: () => "Compare",
  cell: ({ row }) => <CompareCheckbox part={row.original} />,
  meta: { className: "col-span-2 lg:w-px" },
};

const addColumn = (columns: ColumnDef<Part.Summary>[]) => [compareColumn, ...columns];

/** A table of parts with their prices, where the visitor chooses which ones to compare. */
export default function CompareTable({ part, data }: { part: Products; data: Part.Summary[] }) {
  return <PricedTable part={part} data={data} columns={addColumn} />;
}

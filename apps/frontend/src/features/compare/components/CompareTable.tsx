"use client";

import Part, { Products } from "@pc-builder/shared/part";
import { ColumnDef } from "@tanstack/react-table";

import PricedTable from "@/features/retail/components/PricedTable";
import { useT } from "@/i18n/client";

import { useCompare } from "../hooks/useCompare";
import { MAX_COMPARED } from "../utils/address";

function CompareCheckbox({ part }: { part: Part.Summary }) {
  const t = useT("compare");
  const { has, full, toggle } = useCompare(part.part);
  const checked = has(part.id);
  const disabled = full && !checked;

  return (
    <label
      title={disabled ? t("atMost", { max: MAX_COMPARED }) : undefined}
      className={`flex min-h-11 w-fit items-center gap-2 lg:min-w-11 lg:justify-center ${
        disabled ? "cursor-not-allowed text-muted" : "cursor-pointer"
      }`}
    >
      <input
        type="checkbox"
        aria-label={t("compareName", { name: part.name })}
        checked={checked}
        disabled={disabled}
        onChange={() => toggle(part)}
        className="size-5 accent-accent"
      />
      <span className="lg:hidden">{t("compare")}</span>
    </label>
  );
}

function CompareHeader() {
  return useT("compare")("compare");
}

// Made once: a new column would replace the checkboxes, and lose the focus.
const compareColumn: ColumnDef<Part.Summary> = {
  id: "compare",
  header: () => <CompareHeader />,
  cell: ({ row }) => <CompareCheckbox part={row.original} />,
  meta: { className: "col-span-2 lg:w-px" },
};

const addColumn = (columns: ColumnDef<Part.Summary>[]) => [compareColumn, ...columns];

/** A table of parts with their prices, where the visitor chooses which ones to compare. */
export default function CompareTable({ part, data }: { part: Products; data: Part.Summary[] }) {
  return <PricedTable part={part} data={data} columns={addColumn} />;
}

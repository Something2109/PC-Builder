"use client";

import Part, { Products } from "@pc-builder/shared/part";
import { ColumnDef } from "@tanstack/react-table";

import SummaryTable from "@/features/part/components/summary/SummaryTable";

import { useOffers } from "../hooks/useOffers";
import { priceColumn } from "./priceColumn";

type Columns = ColumnDef<Part.Summary>[];

/** A table of parts with what they cost. */
export default function PricedTable({
  part,
  data,
  columns = (cols) => cols,
}: {
  part: Products;
  data: Part.Summary[];
  columns?: (cols: Columns) => Columns;
}) {
  const offers = useOffers(data.map(({ id }) => id));

  return (
    <SummaryTable
      part={part}
      data={data}
      columns={(cols: Columns) => [...columns(cols), priceColumn(offers)]}
    />
  );
}

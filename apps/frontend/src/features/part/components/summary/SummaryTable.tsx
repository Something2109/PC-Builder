"use client";

import Part, { Products } from "@pc-builder/shared/part";
import { ColumnDef, getCoreRowModel, useReactTable } from "@tanstack/react-table";
import { TableHTMLAttributes } from "react";
import React from "react";

import { DataTable } from "@/components/ui/Table";

import Accessory from "./Accessory";
import AIO from "./AIO";
import Case from "./Case";
import Cooler from "./Cooler";
import CPU from "./CPU";
import CPUBlock from "./CPUBlock";
import Fan from "./Fan";
import GPU from "./GPU";
import GraphicCard from "./GraphicCard";
import HDD from "./HDD";
import Mainboard from "./Mainboard";
import { PartColumns } from "./Part";
import PSU from "./PSU";
import Pump from "./Pump";
import Radiator from "./Radiator";
import RAM from "./RAM";
import SSD from "./SSD";

export const SummaryInfoComponent = {
  [Products.CPU]: CPU,
  [Products.GPU]: GPU,
  [Products.GRAPHIC_CARD]: GraphicCard,
  [Products.MAIN]: Mainboard,
  [Products.RAM]: RAM,
  [Products.HDD]: HDD,
  [Products.PSU]: PSU,
  [Products.CASE]: Case,
  [Products.COOLER]: Cooler,
  [Products.AIO]: AIO,
  [Products.FAN]: Fan,
  [Products.SSD]: SSD,
  [Products.CPU_BLOCK]: CPUBlock,
  [Products.PUMP]: Pump,
  [Products.RADIATOR]: Radiator,
  [Products.ACCESSORY]: Accessory,
};

export default function SummaryTable<Type extends Products, Data = Part.Summary<Type>>({
  part,
  data,
  columns = [],
  compact,
  ...rest
}: {
  part: Type;
  data: Data[];
  columns?: ColumnDef<Data>[] | ((cols: ColumnDef<Data>[]) => ColumnDef<Data>[]);
  /** Leave the brand and the series out, for a narrow place. */
  compact?: boolean;
} & TableHTMLAttributes<HTMLTableElement>) {
  const columnList = React.useMemo(() => {
    const partColumns = [
      ...(compact ? PartColumns.filter(({ id }) => id === "name") : PartColumns),
      ...(SummaryInfoComponent[part] ?? []),
    ] as ColumnDef<Data>[];

    return columns instanceof Function ? columns(partColumns) : [...partColumns, ...columns];
  }, [part, columns, compact]);

  const table = useReactTable({
    data,
    columns: columnList,
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <DataTable
      table={table}
      isLoading={false}
      className={rest.className}
      tableClassName="w-full text-sm border-separate border-spacing-0 lg:[&_:is(th,td)]:px-2.5"
      theadClassName="hidden lg:table-header-group bg-well text-muted font-bold sticky top-0 z-10"
      rowClassName="grid grid-cols-2 border-b border-border py-2 max-lg:*:py-1 max-lg:*:text-left max-lg:*:empty:hidden lg:table-row *:lg:border-b *:lg:border-border hover:bg-accent/5"
    />
  );
}

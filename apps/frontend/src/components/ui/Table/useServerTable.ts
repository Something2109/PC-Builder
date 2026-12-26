"use client";

import { TablePage } from "@pc-builder/shared/API";
import * as API from "@pc-builder/shared/API";
import { ColumnDef, getCoreRowModel, SortingState, useReactTable } from "@tanstack/react-table";

import { useTableState } from "./useTableState";

/** A table whose pages and sorting are made by the backend, from the state of useTableState. */
export function useServerTable<TData, TQuery extends API.PageOptions>({
  data,
  columns,
  tableState: { state, setSort },
}: {
  data?: TablePage<TData>;
  columns: ColumnDef<TData>[];
  tableState: Pick<ReturnType<typeof useTableState<TQuery>>, "state" | "setSort">;
}) {
  const sorting: SortingState = state.sort_key
    ? [{ id: state.sort_key, desc: state.sort_order === "desc" }]
    : [];

  return useReactTable({
    data: data?.data ?? [],
    columns,
    pageCount: data?.totalPages ?? -1,
    state: { pagination: { pageIndex: state.page - 1, pageSize: state.limit }, sorting },
    onSortingChange: (updater) => {
      const [next] = typeof updater === "function" ? updater(sorting) : updater;
      setSort(next?.id, next && (next.desc ? "desc" : "asc"));
    },
    manualPagination: true,
    manualSorting: true,
    getCoreRowModel: getCoreRowModel(),
  });
}

"use client";

import { AliasRecord, Products } from "@pc-builder/shared/part";
import { ColumnDef } from "@tanstack/react-table";
import React from "react";

import { DataTable, TablePagination, useServerTable, useTableState } from "@/components/ui/Table";
import { useNotice } from "@/hooks/useNotice";
import { NoticeBanner } from "@/ui/Feedback/NoticeBanner";

import {
  AliasQuery,
  AliasValue,
  useAliasList,
  useDeleteAlias,
  useSaveAlias,
} from "../../hooks/useAliases";
import { AddAliasForm } from "./AddAliasForm";

/** The alias in the form: an existing one with its id, or a new one. */
export type AliasDraft = Partial<AliasValue> & { id?: number };

const EMPTY_DRAFT: AliasDraft = {};

interface AliasesTabProps {
  draft: AliasDraft | null;
  onDraftChange: (draft: AliasDraft | null) => void;
}

const toFormValue = ({ id, product, info, attribute, alias }: AliasDraft) =>
  product && attribute ? { id, product, info: info ?? "", attribute, alias: alias ?? "" } : null;

export function AliasesTab({ draft, onDraftChange }: AliasesTabProps) {
  const tableState = useTableState<AliasQuery>({
    initialState: { page: 1, limit: 10, sort_key: "createdAt", sort_order: "desc" },
  });
  const { state, setFilter, setPage, setPageSize } = tableState;

  const { notice, notify } = useNotice();
  const { data, isLoading } = useAliasList(state);
  const saveAlias = useSaveAlias(notify);
  const { mutate: deleteAlias } = useDeleteAlias(notify);

  const columns = React.useMemo<ColumnDef<AliasRecord>[]>(
    () => [
      {
        accessorKey: "product",
        header: "Product",
        cell: ({ getValue }) => (
          <span className="font-semibold text-text">{getValue<string>().toUpperCase()}</span>
        ),
      },
      {
        accessorKey: "info",
        header: "Sub-Component",
        cell: ({ getValue }) => (
          <span className="font-mono text-muted">
            {getValue<string>() || <span className="text-muted italic">basic</span>}
          </span>
        ),
      },
      {
        accessorKey: "attribute",
        header: "Attribute",
        cell: ({ getValue }) => (
          <span className="font-mono text-accent-link">{getValue<string>()}</span>
        ),
      },
      {
        accessorKey: "alias",
        header: "Raw Key (Alias)",
        cell: ({ getValue }) => (
          <span className="font-mono text-success">{getValue<string>()}</span>
        ),
      },
      {
        accessorKey: "source",
        header: "Source",
        cell: ({ getValue }) => {
          const source = getValue<string>();
          return (
            <span
              className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold ${
                source === "seed"
                  ? "bg-accent/10 text-accent-link border border-accent/20"
                  : source === "manual"
                    ? "bg-accent/10 text-accent-link border border-accent/20"
                    : "bg-success/10 text-success border border-success/20"
              }`}
            >
              {source.toUpperCase()}
            </span>
          );
        },
      },
      {
        id: "actions",
        header: "Actions",
        cell: ({ row }) => (
          <div className="text-right">
            <button
              type="button"
              onClick={() => {
                if (confirm("Are you sure you want to delete this alias mapping?")) {
                  deleteAlias(row.original.id);
                }
              }}
              className="text-[10px] text-danger hover:text-danger font-bold hover:underline cursor-pointer"
            >
              Delete
            </button>
          </div>
        ),
      },
    ],
    [deleteAlias]
  );
  const table = useServerTable({ data, columns, tableState });

  return (
    <div className="flex flex-col gap-6">
      <NoticeBanner notice={notice} />

      {draft ? (
        <AddAliasForm
          key={JSON.stringify(draft)}
          initialValue={toFormValue(draft)}
          onSubmit={(value) =>
            saveAlias.mutate({ id: draft.id, ...value }, { onSuccess: () => onDraftChange(null) })
          }
          onCancel={() => onDraftChange(null)}
          isPending={saveAlias.isPending}
        />
      ) : (
        <button
          type="button"
          onClick={() => onDraftChange(EMPTY_DRAFT)}
          className="w-full py-2.5 bg-accent/10 hover:bg-accent/25 border border-accent/20 hover:border-accent/40 text-accent-link font-bold text-xs rounded-lg transition-all cursor-pointer inline-flex items-center justify-center gap-1.5"
        >
          + Register New Custom Alias Mapping
        </button>
      )}

      <div className="flex flex-col sm:flex-row gap-4 items-center">
        <input
          type="text"
          aria-label="Search raw alias key"
          placeholder="Search raw alias key..."
          value={state.alias ?? ""}
          onChange={(e) => setFilter("alias", e.target.value || undefined)}
          className="flex-1 bg-background border border-border rounded-lg px-3 py-2 text-xs text-text placeholder-muted focus:outline-none focus:border-accent w-full"
        />
        <div className="w-full sm:w-60">
          <select
            aria-label="Product"
            value={state.product ?? ""}
            onChange={(e) => setFilter("product", e.target.value || undefined)}
            className="bg-background border border-border rounded-lg px-3 py-2 text-xs text-text focus:outline-none focus:border-accent w-full"
          >
            <option value="">All Products</option>
            <option value="basic">BASIC INFO</option>
            {Object.values(Products).map((product) => (
              <option key={product} value={product}>
                {product.toUpperCase()}
              </option>
            ))}
          </select>
        </div>
      </div>

      <DataTable
        table={table}
        isLoading={isLoading}
        loadingMessage="Loading alias mappings..."
        emptyMessage="No alias mappings found matching search."
        onRowClick={({ id, product, info, attribute, alias }) =>
          onDraftChange({ id, product, info, attribute, alias })
        }
      />

      {data && (
        <TablePagination
          total={data.total}
          page={data.page}
          totalPages={data.totalPages}
          pageSize={state.limit}
          onPageSizeChange={setPageSize}
          onPageChange={setPage}
          entryLabel="entries"
        />
      )}
    </div>
  );
}

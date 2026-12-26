"use client";

import { LearnerLogRecord } from "@pc-builder/shared/part";
import { ColumnDef } from "@tanstack/react-table";
import React from "react";

import { DataTable, TablePagination, useServerTable, useTableState } from "@/components/ui/Table";
import { useNotice } from "@/hooks/useNotice";
import { NoticeBanner } from "@/ui/Feedback/NoticeBanner";

import { AliasValue, LogQuery, useLearnerLogs, useReviewLog } from "../../hooks/useAliases";

/** The guesses of the learner. Selecting one proposes it as a new alias. */
export function LearnerLogsTab({ onSelect }: { onSelect: (alias: AliasValue) => void }) {
  const tableState = useTableState<LogQuery>({
    initialState: { page: 1, limit: 10, sort_key: "createdAt", sort_order: "desc" },
  });
  const { state, setFilter, setPage, setPageSize } = tableState;

  const { notice, notify } = useNotice();
  const { data, isLoading } = useLearnerLogs(state);
  const { mutate: reviewLog } = useReviewLog(notify);

  const columns = React.useMemo<ColumnDef<LearnerLogRecord>[]>(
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
        header: "Target Attribute",
        cell: ({ getValue }) => (
          <span className="font-mono text-accent-link">{getValue<string>()}</span>
        ),
      },
      {
        accessorKey: "raw_key",
        header: "Raw Key Learned",
        cell: ({ getValue }) => (
          <span className="font-mono text-warning">{getValue<string>()}</span>
        ),
      },
      {
        accessorKey: "match_score",
        header: "Score",
        cell: ({ getValue }) => <span className="font-bold text-text">{getValue<number>()}</span>,
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ getValue }) => {
          const status = getValue<string>();
          return (
            <span
              className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold ${
                status === "auto"
                  ? "bg-warning/10 text-warning border border-warning/20"
                  : status === "approved"
                    ? "bg-success/10 text-success border border-success/20"
                    : "bg-danger/10 text-danger border border-danger/20"
              }`}
            >
              {status.toUpperCase()}
            </span>
          );
        },
      },
      {
        id: "actions",
        header: "Actions",
        cell: ({ row }) => {
          const log = row.original;
          return (
            <div className="text-right">
              {log.status === "auto" ? (
                <div className="flex gap-2 justify-end">
                  <button
                    type="button"
                    onClick={() => reviewLog({ id: log.id, verdict: "approve" })}
                    className="text-[10px] text-success hover:text-success font-bold hover:underline cursor-pointer"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => reviewLog({ id: log.id, verdict: "reject" })}
                    className="text-[10px] text-danger hover:text-danger font-bold hover:underline cursor-pointer"
                  >
                    Reject
                  </button>
                </div>
              ) : (
                <span className="text-muted italic text-[10px]">Reviewed</span>
              )}
            </div>
          );
        },
      },
    ],
    [reviewLog]
  );
  const table = useServerTable({ data, columns, tableState });

  return (
    <div className="flex flex-col gap-6">
      <NoticeBanner notice={notice} />

      <div className="w-full sm:w-60 self-end">
        <select
          aria-label="Status"
          value={state.status ?? ""}
          onChange={(e) => setFilter("status", e.target.value || undefined)}
          className="bg-background border border-border rounded-lg px-3 py-2 text-xs text-text focus:outline-none focus:border-accent w-full"
        >
          <option value="">All Logs</option>
          <option value="auto">Auto Learned (Unreviewed)</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      <DataTable
        table={table}
        isLoading={isLoading}
        loadingMessage="Loading learning logs..."
        emptyMessage="No learning events found in history."
        onRowClick={({ product, info, attribute, raw_key }) =>
          onSelect({ product, info, attribute, alias: raw_key })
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
          entryLabel="logs"
        />
      )}
    </div>
  );
}

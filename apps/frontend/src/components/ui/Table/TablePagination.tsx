"use client";

import React from "react";

interface TablePaginationProps {
  total: number;
  page: number;
  totalPages: number;
  pageSize?: number;
  onPageSizeChange?: (size: number) => void;
  onPageChange: (page: number) => void;
  entryLabel?: string;
}

// Generate the list of pages to show (with ellipsis if total pages is large)
function getPageNumbers(current: number, total: number): (number | string)[] {
  const pages: (number | string)[] = [];

  if (total <= 7) {
    for (let i = 1; i <= total; i++) {
      pages.push(i);
    }
  } else {
    // Always show page 1
    pages.push(1);

    if (current > 3) {
      pages.push("...");
    }

    const start = Math.max(2, current - 1);
    const end = Math.min(total - 1, current + 1);

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }

    if (current < total - 2) {
      pages.push("...");
    }

    // Always show last page
    pages.push(total);
  }

  return pages;
}

export function TablePagination({
  total,
  page,
  totalPages,
  pageSize,
  onPageSizeChange,
  onPageChange,
  entryLabel = "entries",
}: TablePaginationProps) {
  if (total === 0) return null;

  const showLimitSelect = pageSize !== undefined && onPageSizeChange !== undefined;

  return (
    <div className="flex flex-col sm:flex-row gap-4 justify-between items-center text-sm text-text/65 mt-4">
      <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4">
        <div>
          Showing page <span className="text-text font-bold">{page}</span> of{" "}
          <span className="text-text font-bold">{totalPages || 1}</span> (
          <span className="text-text font-bold">{total}</span> total {entryLabel})
        </div>
        {showLimitSelect && (
          <div className="flex items-center gap-1.5">
            <span>Show</span>
            <select
              value={pageSize}
              onChange={(e) => {
                onPageSizeChange(Number(e.target.value));
              }}
              className="bg-card shadow-soft border border-transparent rounded-xl px-2.5 py-1 text-sm text-text focus:outline-none focus:border-accent transition-colors"
            >
              {[5, 10, 20, 30, 40, 50].map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
            <span>entries</span>
          </div>
        )}
      </div>
      <div className="flex gap-1.5 items-center select-none">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="px-3 py-1.5 rounded-xl bg-card shadow-soft border border-transparent hover:bg-accent/10 hover:border-accent/40 hover:text-text disabled:opacity-40 disabled:hover:bg-card disabled:hover:border-border disabled:hover:text-muted text-muted font-semibold cursor-pointer transition-all"
        >
          &larr; Prev
        </button>
        {getPageNumbers(page, totalPages).map((p, idx) => {
          if (p === "...") {
            return (
              <span key={`ell-${idx}`} className="px-1.5 text-text/30">
                ...
              </span>
            );
          }
          const isCurrent = p === page;
          return (
            <button
              key={`page-${p}`}
              type="button"
              onClick={() => onPageChange(Number(p))}
              className={`px-3.5 py-1.5 rounded-xl border text-sm font-semibold cursor-pointer transition-all ${
                isCurrent
                  ? "bg-accent border-accent text-on-accent font-bold"
                  : "bg-card shadow-soft border-transparent text-muted hover:bg-accent/10 hover:border-accent/40 hover:text-text"
              }`}
            >
              {p}
            </button>
          );
        })}
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="px-3 py-1.5 rounded-xl bg-card shadow-soft border border-transparent hover:bg-accent/10 hover:border-accent/40 hover:text-text disabled:opacity-40 disabled:hover:bg-card disabled:hover:border-border disabled:hover:text-muted text-muted font-semibold cursor-pointer transition-all"
        >
          Next &rarr;
        </button>
      </div>
    </div>
  );
}

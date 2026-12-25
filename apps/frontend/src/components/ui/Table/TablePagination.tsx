"use client";

import Link from "next/link";
import { ReactNode } from "react";

interface TablePaginationProps {
  total: number;
  page: number;
  totalPages: number;
  pageSize?: number;
  onPageSizeChange?: (size: number) => void;
  /** The address of a page. The pages are links then, to open in a new tab too. */
  getHref?: (page: number) => string;
  /** Without addresses: called with the chosen page. */
  onPageChange?: (page: number) => void;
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

const itemClass =
  "px-3 py-1.5 rounded-xl border text-sm font-semibold transition-all cursor-pointer";
const idleClass =
  "bg-card shadow-soft border-transparent text-muted hover:bg-accent/10 hover:border-accent/40 hover:text-text";

function PageItem({
  page,
  current,
  disabled,
  label,
  getHref,
  onPageChange,
  children,
}: Pick<TablePaginationProps, "getHref" | "onPageChange"> & {
  page: number;
  current?: boolean;
  disabled?: boolean;
  label?: string;
  children: ReactNode;
}) {
  if (disabled)
    return (
      <span
        aria-disabled
        className={`${itemClass} bg-card border-transparent opacity-40 cursor-default!`}
      >
        {children}
      </span>
    );

  const props = {
    "aria-label": label,
    "aria-current": current ? ("page" as const) : undefined,
    className: `${itemClass} ${current ? "bg-accent border-accent text-on-accent" : idleClass}`,
  };
  return getHref ? (
    <Link href={getHref(page)} {...props}>
      {children}
    </Link>
  ) : (
    <button type="button" onClick={() => onPageChange?.(page)} {...props}>
      {children}
    </button>
  );
}

export function TablePagination({
  total,
  page,
  totalPages,
  pageSize,
  onPageSizeChange,
  getHref,
  onPageChange,
  entryLabel = "entries",
}: TablePaginationProps) {
  if (total === 0) return null;

  const link = { getHref, onPageChange };
  const sizes = [...new Set([5, 10, 20, 30, 40, 50, pageSize ?? 50])].sort((a, b) => a - b);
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
              {sizes.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
            <span>entries</span>
          </div>
        )}
      </div>
      <nav aria-label="Pages" className="flex flex-wrap gap-1.5 items-center select-none">
        <PageItem page={page - 1} disabled={page <= 1} label="Previous page" {...link}>
          &larr; Prev
        </PageItem>
        {getPageNumbers(page, totalPages).map((p, idx) =>
          typeof p === "string" ? (
            <span key={`ell-${idx}`} className="px-1.5 text-muted">
              {p}
            </span>
          ) : (
            <PageItem key={p} page={p} current={p === page} label={`Page ${p}`} {...link}>
              {p}
            </PageItem>
          )
        )}
        <PageItem page={page + 1} disabled={page >= totalPages} label="Next page" {...link}>
          Next &rarr;
        </PageItem>
      </nav>
    </div>
  );
}

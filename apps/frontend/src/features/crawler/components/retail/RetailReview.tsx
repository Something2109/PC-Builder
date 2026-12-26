"use client";

import { MatchStatus, RetailProductRecord } from "@pc-builder/shared/retailer/Product";
import Link from "next/link";
import { useState } from "react";

import { useNotice } from "@/hooks/useNotice";
import { NoticeBanner } from "@/ui/Feedback/NoticeBanner";

import { useRematch, useRetailDecision, useRetailProducts } from "../../hooks/useRetail";

const FILTERS: [MatchStatus | "", string][] = [
  [MatchStatus.REVIEW, "To review"],
  [MatchStatus.MATCHED, "Matched"],
  [MatchStatus.APPROVED, "Approved"],
  [MatchStatus.REJECTED, "Not in the catalog"],
  [MatchStatus.UNMATCHED, "Nothing close"],
  ["", "All"],
];

const button =
  "px-3 py-1.5 rounded-lg border border-border text-xs font-semibold cursor-pointer " +
  "hover:bg-border disabled:opacity-50 disabled:cursor-default";

export default function RetailReview() {
  const [status, setStatus] = useState<MatchStatus | "">(MatchStatus.REVIEW);
  const [name, setName] = useState("");
  const [page, setPage] = useState(1);

  const { notice, notify } = useNotice();
  const { data, isLoading, isError } = useRetailProducts({
    page,
    status: status || undefined,
    name: name || undefined,
  });
  const decision = useRetailDecision(notify);
  const rematch = useRematch(notify);

  // The last answer of a page can empty it.
  if (data && page > 1 && page > data.totalPages) setPage(Math.max(1, data.totalPages));

  return (
    <div className="space-y-4">
      <NoticeBanner notice={notice} />

      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map(([value, label]) => (
          <button
            key={label}
            type="button"
            aria-pressed={status === value}
            onClick={() => {
              setStatus(value);
              setPage(1);
            }}
            className={`${button} ${status === value ? "bg-accent text-on-accent" : "bg-well"}`}
          >
            {label}
          </button>
        ))}
        <input
          type="search"
          aria-label="Search a product"
          placeholder="Search a product"
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setPage(1);
          }}
          className="bg-background border border-border rounded-lg px-3 py-1.5 text-xs"
        />
        <button
          type="button"
          disabled={rematch.isPending}
          onClick={() => rematch.mutate()}
          className={`${button} bg-well ml-auto`}
        >
          {rematch.isPending ? "Matching..." : "Match again"}
        </button>
      </div>

      {isLoading && <p className="text-muted">Loading...</p>}
      {isError && <p className="text-danger">Failed to load the products.</p>}
      {data?.total === 0 && <p className="text-muted">No product here.</p>}

      <ul className="space-y-3">
        {data?.data.map((product) => (
          <RetailItem
            key={product.link}
            product={product}
            disabled={decision.isPending}
            onDecide={(partId) => decision.mutate({ link: product.link, partId })}
          />
        ))}
      </ul>

      {data && data.totalPages > 1 && (
        <div className="flex items-center gap-3 text-xs">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
            className={button}
          >
            Previous
          </button>
          <span>
            Page {data.page} of {data.totalPages} ({data.total} products)
          </span>
          <button
            type="button"
            disabled={page >= data.totalPages}
            onClick={() => setPage(page + 1)}
            className={button}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}

function RetailItem({
  product,
  disabled,
  onDecide,
}: {
  product: RetailProductRecord;
  disabled: boolean;
  onDecide: (partId: string | null) => void;
}) {
  const { part, status, candidates } = product;
  const choices = candidates.filter(({ id }) => id !== part?.id);

  return (
    <li className="bg-card rounded-xl shadow-soft p-4 space-y-3">
      <div className="flex flex-wrap justify-between gap-2">
        <a
          href={product.link}
          target="_blank"
          rel="noreferrer"
          className="font-semibold hover:underline"
        >
          {product.name}
        </a>
        <span className="text-sm text-muted">
          {product.retailer} · {product.price ? `${product.price.toLocaleString()} ₫` : "No price"}
          {!product.availability && " · Out of stock"}
        </span>
      </div>

      {part && (
        <p className="text-sm">
          Linked to{" "}
          <Link
            href={`/part/${product.product}/${part.slug}`}
            className="text-accent-link hover:underline"
          >
            {part.name}
          </Link>
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        {status === MatchStatus.MATCHED && part && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => onDecide(part.id)}
            className={button}
          >
            Confirm
          </button>
        )}
        {choices.map(({ id, name, score }) => (
          <button
            key={id}
            type="button"
            disabled={disabled}
            onClick={() => onDecide(id)}
            className={button}
          >
            {name} ({Math.round(score * 100)}%)
          </button>
        ))}
        {status !== MatchStatus.REJECTED && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => onDecide(null)}
            className={`${button} text-danger`}
          >
            None of these
          </button>
        )}
      </div>
    </li>
  );
}

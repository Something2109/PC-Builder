"use client";

import Part, { Products } from "@pc-builder/shared/part";
import Link from "next/link";
import { useState } from "react";

import PartPicture from "@/features/part/components/catalog/PartPicture";
import { PartPrice } from "@/features/retail/components/priceColumn";
import { useOffers } from "@/features/retail/hooks/useOffers";
import { ChoiceInput } from "@/ui/Input/ChoiceInput";
import { Surface } from "@/ui/Surface";

import { ComparedPart, useCompare } from "../hooks/useCompare";
import { compareHref } from "../utils/address";
import { ComparisonGroup, ComparisonRow, RowStatus } from "../utils/comparison";

export type CompareColumn = ComparedPart & Pick<Part.Model, "image_url">;

/** Stays in sight when the table scrolls sideways, so it needs a background. */
const NAME_CLASS =
  "sticky left-0 z-10 w-32 min-w-32 border-r border-border bg-card p-3 text-left align-top sm:w-56 sm:min-w-56";

const MARKS: Record<RowStatus, string | null> = {
  same: null,
  different: "≠ Differs",
  unknown: "? Not known for all",
};

function SpecRow({ row: { label, cells, status } }: { row: ComparisonRow }) {
  const different = status === "different";

  return (
    <tr className="*:border-b *:border-border">
      <th scope="row" className={`${NAME_CLASS} font-semibold wrap-anywhere`}>
        {label}
        {MARKS[status] && (
          <span
            className={`mt-0.5 block text-xs ${
              different ? "font-bold text-accent-link" : "font-normal text-muted"
            }`}
          >
            {MARKS[status]}
          </span>
        )}
      </th>
      {cells.map(({ state, text }, index) => (
        <td
          // The columns have no other identity here, and never move.
          key={index}
          className={`p-3 align-top wrap-anywhere ${different ? "bg-accent/10" : ""} ${
            state === "known" ? (different ? "font-semibold" : "") : "italic text-muted"
          }`}
        >
          {text}
        </td>
      ))}
    </tr>
  );
}

/** Parts of one kind side by side. */
export default function CompareView({
  product,
  parts,
  groups,
}: {
  product: Products;
  parts: CompareColumn[];
  groups: ComparisonGroup[];
}) {
  const [onlyDifferences, setOnlyDifferences] = useState(false);
  const offers = useOffers(parts.map(({ id }) => id));
  const { remove } = useCompare(product);

  // A row not known for every part may hide a difference, so it stays.
  const shown = onlyDifferences
    ? groups
        .map(({ title, rows }) => ({ title, rows: rows.filter(({ status }) => status !== "same") }))
        .filter(({ rows }) => rows.length > 0)
    : groups;

  return (
    <div className="space-y-4">
      <div className="w-fit">
        <ChoiceInput
          type="checkbox"
          name="differences"
          value="Only show differences"
          checked={onlyDifferences}
          onChange={() => setOnlyDifferences(!onlyDifferences)}
        />
      </div>

      <Surface className="overflow-hidden p-0!">
        {/* It can be focused, so the arrow keys scroll it. */}
        <div
          role="region"
          aria-label="Comparison"
          tabIndex={0}
          className="overflow-x-auto focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-accent-link"
        >
          <table className="w-full border-separate border-spacing-0 text-sm">
            <caption className="sr-only">The specifications of the parts, side by side</caption>
            <thead>
              <tr className="*:border-b *:border-border">
                <th scope="col" className={NAME_CLASS}>
                  Part
                </th>
                {parts.map(({ id, name, slug, image_url }) => (
                  <th
                    key={id}
                    scope="col"
                    className="min-w-40 p-3 text-left align-top font-normal sm:min-w-52"
                  >
                    <PartPicture part={product} src={image_url ?? undefined} className="size-24" />
                    <Link
                      href={`/part/${product}/${slug}`}
                      className="mt-3 block font-bold hover:text-accent-link hover:underline"
                    >
                      {name}
                    </Link>
                    <Link
                      href={compareHref(
                        product,
                        parts.filter((part) => part.id !== id).map((part) => part.slug)
                      )}
                      scroll={false}
                      onClick={() => remove(id)}
                      aria-label={`Remove ${name} from the comparison`}
                      className="mt-1 inline-block py-2 text-muted hover:text-danger hover:underline"
                    >
                      ✕ Remove
                    </Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr className="*:border-b *:border-border">
                <th scope="row" className={`${NAME_CLASS} font-semibold`}>
                  Cheapest in stock
                </th>
                {parts.map(({ id }) => (
                  <td key={id} className="p-3 align-top">
                    <PartPrice partId={id} state={offers} />
                  </td>
                ))}
              </tr>
            </tbody>
            {shown.map(({ title, rows }) => (
              <tbody key={title}>
                <tr>
                  <th
                    scope="rowgroup"
                    colSpan={parts.length + 1}
                    className="border-b border-border bg-well p-3 text-left font-bold"
                  >
                    <span className="sticky left-3">{title}</span>
                  </th>
                </tr>
                {rows.map((row) => (
                  <SpecRow key={row.label} row={row} />
                ))}
              </tbody>
            ))}
          </table>
        </div>
        {shown.length === 0 && (
          <p role="status" className="p-6 text-center text-muted">
            {groups.length === 0
              ? "No specification of these parts is known yet."
              : "Every known specification of these parts is the same."}
          </p>
        )}
      </Surface>
    </div>
  );
}

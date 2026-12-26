"use client";

import { Products } from "@pc-builder/shared/part";

import { Button, PrimaryButton, PrimaryLink } from "@/ui/Button";

import { useCompare } from "../hooks/useCompare";
import { compareHref, MAX_COMPARED, MIN_COMPARED } from "../utils/address";

/** The parts chosen to be compared. It stays at the bottom of the screen, below the page. */
export default function CompareBar({ part }: { part: Products }) {
  const { parts, remove, choose } = useCompare(part);
  if (parts.length === 0) return null;

  const ready = parts.length >= MIN_COMPARED;

  return (
    <section
      aria-label="Parts to compare"
      className="surface sticky bottom-3 z-30 flex flex-wrap items-center gap-3 border border-border p-3 sm:px-5"
    >
      <p role="status" className="text-sm font-semibold">
        {parts.length} of {MAX_COMPARED} chosen
        {!ready && <span className="font-normal text-muted"> · choose one more to compare</span>}
      </p>

      {/* The names scroll sideways on phones, to leave the list in sight. */}
      <ul className="order-last flex min-w-0 basis-full gap-2 overflow-x-auto p-1 lg:order-none lg:flex-1 lg:basis-0">
        {parts.map(({ id, name }) => (
          <li key={id} className="well flex shrink-0 items-center pl-3 text-sm">
            <span title={name} className="max-w-40 truncate">
              {name}
            </span>
            <button
              type="button"
              aria-label={`Remove ${name} from the comparison`}
              onClick={() => remove(id)}
              className="size-10 shrink-0 cursor-pointer rounded-lg hover:text-danger"
            >
              ✕
            </button>
          </li>
        ))}
      </ul>

      <div className="ml-auto flex gap-2">
        <Button type="button" onClick={() => choose([])}>
          Clear
        </Button>
        {ready ? (
          <PrimaryLink
            href={compareHref(
              part,
              parts.map(({ slug }) => slug)
            )}
          >
            Compare
          </PrimaryLink>
        ) : (
          <PrimaryButton disabled>Compare</PrimaryButton>
        )}
      </div>
    </section>
  );
}

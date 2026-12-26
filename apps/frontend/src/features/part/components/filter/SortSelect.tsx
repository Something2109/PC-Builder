"use client";

import { Products } from "@pc-builder/shared/part";
import { useRouter } from "next/navigation";

import { useT } from "@/i18n/client";

import { DatedProducts } from "../utils/dated";

const CommonOptions = {
  "name:asc": "sortNameUp",
  "name:desc": "sortNameDown",
  "price:asc": "sortPriceUp",
  "price:desc": "sortPriceDown",
} as const;

const DateOptions = {
  "launch_date:desc": "sortNewest",
  "launch_date:asc": "sortOldest",
} as const;

const DEFAULT_SORT = "name:asc";

/** Choose the order of a part list. Keeps the other parameters and returns to the first page. */
export function SortSelect({
  part,
  params,
  onChange,
}: {
  part: Products;
  params: URLSearchParams;
  onChange: (params: URLSearchParams) => void;
}) {
  const t = useT("part");
  const options = DatedProducts.has(part) ? { ...CommonOptions, ...DateOptions } : CommonOptions;
  const current = `${params.get("sort_key")}:${params.get("sort_order") ?? "asc"}`;

  return (
    <label className="flex items-center gap-2 text-sm text-text/70">
      <span>{t("sortBy")}</span>
      <select
        value={current in options ? current : DEFAULT_SORT}
        onChange={(event) => {
          const [key, order] = event.target.value.split(":");
          const next = new URLSearchParams(params);
          next.set("sort_key", key);
          next.set("sort_order", order);
          next.delete("page");
          onChange(next);
        }}
        className="bg-well border border-transparent rounded-xl px-3 py-2.5 text-sm font-semibold text-text focus:outline-none focus:border-accent transition-colors cursor-pointer"
      >
        {Object.entries(options).map(([value, text]) => (
          <option key={value} value={value}>
            {t(text)}
          </option>
        ))}
      </select>
    </label>
  );
}

/** A SortSelect for the server rendered lists, which read the order from the URL. */
export function LinkSortSelect({ part, query }: { part: Products; query: string }) {
  const router = useRouter();

  return (
    <SortSelect
      part={part}
      params={new URLSearchParams(query)}
      onChange={(params) => router.push(`/part/${part}?${params}`)}
    />
  );
}

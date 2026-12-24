"use client";

import { useRouter } from "next/navigation";

const Options = {
  "name:asc": "Name (A–Z)",
  "name:desc": "Name (Z–A)",
  "launch_date:desc": "Newest first",
  "launch_date:asc": "Oldest first",
};

const DEFAULT_SORT = "name:asc";

/** Choose the order of a part list. Keeps the other parameters and returns to the first page. */
export function SortSelect({
  params,
  onChange,
}: {
  params: URLSearchParams;
  onChange: (params: URLSearchParams) => void;
}) {
  const current = `${params.get("sort_key")}:${params.get("sort_order") ?? "asc"}`;

  return (
    <label className="flex items-center gap-2 text-sm text-text/60">
      <span>Sort by</span>
      <select
        value={current in Options ? current : DEFAULT_SORT}
        onChange={(event) => {
          const [key, order] = event.target.value.split(":");
          const next = new URLSearchParams(params);
          next.set("sort_key", key);
          next.set("sort_order", order);
          next.delete("page");
          onChange(next);
        }}
        className="bg-card border border-border rounded-xl px-3 py-2 text-sm font-semibold text-text focus:outline-none focus:border-accent-indigo transition-colors cursor-pointer"
      >
        {Object.entries(Options).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
    </label>
  );
}

/** A SortSelect for the server rendered lists, which read the order from the URL. */
export function LinkSortSelect({ path, query }: { path: string; query: string }) {
  const router = useRouter();

  return (
    <SortSelect
      params={new URLSearchParams(query)}
      onChange={(params) => router.push(`${path}?${params}`)}
    />
  );
}

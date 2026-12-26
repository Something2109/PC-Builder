import { SeriesSummary } from "@pc-builder/shared/part/brand";
import Link from "next/link";

import { getT } from "@/i18n/server";

import { seriesHref } from "../server";

const FIRST = 12;

/** The series of a brand. The many small ones wait behind a button. */
export default async function SeriesList({
  brand,
  series,
}: Readonly<{ brand: string; series: SeriesSummary[] }>) {
  const t = await getT("brand");

  const list = (rows: SeriesSummary[]) => (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {rows.map(({ id, slug, name, total, inStock }) => (
        <li key={id}>
          <Link
            href={seriesHref(brand, slug)}
            className="surface surface-link group block h-full px-4 py-3"
          >
            <span className="font-semibold group-hover:text-accent-link">{name}</span>
            <span className="block text-sm text-text/65">
              {t("partCount", { count: total })}
              {inStock > 0 && <> · {t("inStockCount", { count: inStock })}</>}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="space-y-3">
      {list(series.slice(0, FIRST))}
      {series.length > FIRST && (
        <details>
          <summary className="flex min-h-11 w-fit cursor-pointer items-center text-sm font-semibold text-accent-link hover:underline">
            {t("allSeries", { count: series.length - FIRST })}
          </summary>
          <div className="pt-2">{list(series.slice(FIRST))}</div>
        </details>
      )}
    </div>
  );
}

import type { Metadata } from "next";

import * as API from "@pc-builder/shared/API";
import Part, { Product } from "@pc-builder/shared/part";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { ServerTablePagination } from "@/components/ui/Table";
import {
  brandHref,
  getSeries,
  kindHref,
  MIN_INDEXED_PARTS,
  seriesHref,
  sumKinds,
} from "@/features/brand/server";
import CompareBar from "@/features/compare/components/CompareBar";
import CompareTable from "@/features/compare/components/CompareTable";
import { getLabels, getT } from "@/i18n/server";
import { PageHeader } from "@/layout/Page";
import { LinkTabs } from "@/ui/LinkTabs";
import { loadFresh } from "@/utils/load";
import {
  countPages,
  DEFAULT_PAGE_SIZE,
  pageHref,
  parsePositive,
  toSearchParams,
} from "@/utils/paging";

type Params = Promise<{ slug: string; series: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug, series: seriesSlug } = await params;
  const [t, series] = await Promise.all([getT("brand"), getSeries(slug, seriesSlug)]);
  if (!series) return { title: (await getT("catalog"))("pageNotFound") };

  const { name, brand, kinds } = series;
  const { total } = sumKinds(kinds);
  return {
    title: t("seriesTitle", { brand: brand.name, series: name }),
    description: t("seriesMeta", { brand: brand.name, series: name, count: total }),
    alternates: { canonical: seriesHref(brand.slug, series.slug) },
    ...(total < MIN_INDEXED_PARTS && { robots: { index: false } }),
  };
}

export default async function SeriesPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const { slug, series: seriesSlug } = await params;
  const series = await getSeries(slug, seriesSlug);
  if (!series) return notFound();

  const [t, label] = await Promise.all([getT("brand"), getLabels()]);
  const { id, name, brand, kinds } = series;
  const { total, inStock } = sumKinds(kinds);

  const options = toSearchParams(await searchParams);
  const kind = kinds.find(({ part }) => part === options.get("part")) ?? kinds[0];
  const onlyInStock = options.get("stock") === "1";
  const page = parsePositive(options.get("page"), 1);
  const limit = parsePositive(options.get("limit"), DEFAULT_PAGE_SIZE);

  const pathname = seriesHref(brand.slug, series.slug);
  const queryOf = (part: string, stock: boolean) =>
    new URLSearchParams({
      ...(part !== kinds[0].part && { part }),
      ...(stock && { stock: "1" }),
    }).toString();
  const query = queryOf(kind.part, onlyInStock);

  const list = new URLSearchParams({
    ...{ brand: String(brand.id), series: String(id) },
    ...{ page: String(page), limit: String(limit) },
    ...(onlyInStock && { price_min: "1", sort_key: "price", sort_order: "asc" }),
  });
  const parts = await loadFresh<API.Payload<Part.Summary>>(`/api/part/${kind.part}?${list}`);
  if (!parts) return notFound();

  const lastPage = countPages(parts.total, limit);
  if (page > lastPage) redirect(pageHref(pathname, query, lastPage, limit));

  return (
    <div className="w-full space-y-6">
      <PageHeader
        back={{ href: brandHref(brand.slug), label: t("backToBrand", { brand: brand.name }) }}
        title={name}
        description={[
          brand.name,
          t("partCount", { count: total }),
          inStock > 0 ? t("inStockCount", { count: inStock }) : t("noneInStock"),
        ].join(" · ")}
      />

      {kinds.length > 1 && (
        <LinkTabs
          label={t("kindsLabel")}
          tabs={kinds.map((other) => ({
            href: pageHref(pathname, queryOf(other.part, onlyInStock), 1),
            text: label(Product.Label[other.part]),
            count: other.total,
            current: other === kind,
          }))}
        />
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <LinkTabs
          label={t("stockLabel")}
          tabs={[false, true].map((stock) => ({
            href: pageHref(pathname, queryOf(kind.part, stock), 1),
            text: stock ? t("onlyInStock") : t("all"),
            count: stock ? kind.inStock : kind.total,
            current: stock === onlyInStock,
          }))}
        />
        <Link
          href={kindHref(kind.part, { brand: brand.id, series: id, inStock: onlyInStock })}
          className="text-sm font-semibold text-accent-link hover:underline"
        >
          {t("filterSeries")} &rarr;
        </Link>
      </div>

      {parts.total === 0 ? (
        <p className="text-text/70">{t("noneOfKind")}</p>
      ) : (
        <>
          <CompareTable part={kind.part} data={parts.list} />
          <ServerTablePagination
            pathname={pathname}
            query={query}
            page={page}
            pageSize={limit}
            total={parts.total}
            entryLabel={t("items")}
          />
        </>
      )}

      <CompareBar part={kind.part} />
    </div>
  );
}

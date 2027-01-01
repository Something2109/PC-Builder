import type { Metadata } from "next";

import { Product, Products } from "@pc-builder/shared/part";
import { Roles } from "@pc-builder/shared/user";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { ServerTablePagination } from "@/components/ui/Table";
import { PartArticles } from "@/features/article/PartArticles";
import { Guard } from "@/features/auth";
import CompareBar from "@/features/compare/components/CompareBar";
import CompareTable from "@/features/compare/components/CompareTable";
import { FilterBar } from "@/features/part/components/filter/FilterBar";
import { LinkSortSelect } from "@/features/part/components/filter/SortSelect";
import { getLabels, getT } from "@/i18n/server";
import { PageHeader, SidebarLayout } from "@/layout/Page";
import { PrimaryLink } from "@/ui/Button";
import { getBackendUrl } from "@/utils/api";
import {
  countPages,
  DEFAULT_PAGE_SIZE,
  pageHref,
  parsePositive,
  toSearchParams,
} from "@/utils/paging";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ part: Product.Name }>;
}): Promise<Metadata> {
  const { part } = await params;
  const [t, label] = await Promise.all([getT("catalog"), getLabels()]);
  if (!Product.Label[part]) return { title: t("pageNotFound") };
  const product = label.inline(Product.Label[part]);

  return {
    title: t("list", { product }),
    description: t("listMeta", { product }),
    alternates: { canonical: `/part/${part}` },
  };
}

export default async function PartListPage({
  params,
  searchParams,
}: {
  params: Promise<{ part: Product.Name }>;
  searchParams: Promise<Record<string, string | string[]>>;
}) {
  const { part } = await params;
  const [t, label] = await Promise.all([getT("catalog"), getLabels()]);
  const product = label.inline(Product.Label[part]);
  const pathname = `/part/${part}`;

  const options = toSearchParams(await searchParams);
  const page = parsePositive(options.get("page"), 1);
  const limit = parsePositive(options.get("limit"), DEFAULT_PAGE_SIZE);
  ["part", "page", "limit", "group"].forEach((key) => options.delete(key));
  const query = options.toString();

  const request = new URLSearchParams(options);
  if (part === Products.RAM) request.set("group", "true");
  request.set("page", String(page));
  request.set("limit", String(limit));

  const response = await fetch(getBackendUrl(`/api/part/${part}?${request.toString()}`));
  if (!response.ok) return notFound();

  const data = await response.json();

  const lastPage = countPages(data.total, limit);
  if (page > lastPage) redirect(pageHref(pathname, query, lastPage, limit));

  return (
    <div className="w-full space-y-6">
      <PageHeader
        back={{ href: "/part", label: t("backToDirectory") }}
        title={t("list", { product })}
        description={t("listText", { product })}
        actions={
          <Guard roles={Roles.ADMIN}>
            <PrimaryLink href={`/part/${part}/new`}>+ Add New {Product.Label[part]}</PrimaryLink>
          </Guard>
        }
      />

      <SidebarLayout
        title={t("filters")}
        sidebar={<FilterBar key={query} className="w-full" part={part} context={options} />}
      >
        {/* Results Summary Bar */}
        <div className="flex flex-wrap justify-between items-center gap-3">
          <span className="text-sm font-semibold text-text/65">
            {t("showing", { count: data.total })}
          </span>
          <LinkSortSelect part={part} query={pageHref("", query, 1, limit).slice(1)} />
        </div>

        {/* Part List Table */}
        <CompareTable part={part} data={data.list} />

        {/* Pagination */}
        <ServerTablePagination
          pathname={pathname}
          query={query}
          page={page}
          pageSize={limit}
          total={data.total}
          entryLabel={t("items")}
        />
      </SidebarLayout>

      {page === 1 && !query && (
        <Suspense fallback={null}>
          <PartArticles part={part} />
        </Suspense>
      )}

      <CompareBar part={part} />
    </div>
  );
}

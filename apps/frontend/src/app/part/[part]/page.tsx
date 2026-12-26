import type { Metadata } from "next";

import { Product } from "@pc-builder/shared/part";
import { Roles } from "@pc-builder/shared/user";
import { notFound, redirect } from "next/navigation";

import { ServerTablePagination } from "@/components/ui/Table";
import { Guard } from "@/features/auth";
import CompareBar from "@/features/compare/components/CompareBar";
import CompareTable from "@/features/compare/components/CompareTable";
import { FilterBar } from "@/features/part/components/filter/FilterBar";
import { LinkSortSelect } from "@/features/part/components/filter/SortSelect";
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
  const label = Product.Label[part];
  if (!label) return { title: "Page not found" };

  return {
    title: `${label} Directory`,
    description: `Compare every ${label} by its specifications, and add one to your PC build.`,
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
  const pathname = `/part/${part}`;

  const options = toSearchParams(await searchParams);
  const page = parsePositive(options.get("page"), 1);
  const limit = parsePositive(options.get("limit"), DEFAULT_PAGE_SIZE);
  ["part", "page", "limit"].forEach((key) => options.delete(key));
  const query = options.toString();

  const response = await fetch(
    getBackendUrl(`/api/part/${part}?${query}&page=${page}&limit=${limit}`)
  );
  if (!response.ok) return notFound();

  const data = await response.json();

  const lastPage = countPages(data.total, limit);
  if (page > lastPage) redirect(pageHref(pathname, query, lastPage, limit));

  return (
    <div className="w-full space-y-6">
      <PageHeader
        back={{ href: "/part", label: "Back to Hardware Directory" }}
        title={`${Product.Label[part]} Directory`}
        description={`Explore the specifications of every ${Product.Label[part]}.`}
        actions={
          <Guard roles={Roles.ADMIN}>
            <PrimaryLink href={`/part/${part}/new`}>+ Add New {Product.Label[part]}</PrimaryLink>
          </Guard>
        }
      />

      <SidebarLayout
        title="Filters"
        sidebar={<FilterBar key={query} className="w-full" part={part} context={options} />}
      >
        {/* Results Summary Bar */}
        <div className="flex flex-wrap justify-between items-center gap-3">
          <span className="text-sm font-semibold text-text/65">
            Showing {data.total} item{data.total !== 1 ? "s" : ""}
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
          entryLabel="items"
        />
      </SidebarLayout>

      <CompareBar part={part} />
    </div>
  );
}

import type { Metadata } from "next";

import Part from "@pc-builder/shared/part";
import { notFound, redirect } from "next/navigation";

import { ServerTablePagination } from "@/components/ui/Table";
import { NoResults } from "@/features/part/components/catalog/NoResults";
import PartPanel from "@/features/part/components/catalog/PartPanel";
import { getT } from "@/i18n/server";
import { PageHeader } from "@/layout/Page";
import { SearchBar } from "@/layout/SearchBar";
import { getBackendUrl } from "@/utils/api";
import {
  countPages,
  DEFAULT_PAGE_SIZE,
  pageHref,
  parsePositive,
  toSearchParams,
} from "@/utils/paging";

type SearchParams = Promise<Record<string, string | string[]>>;

export async function generateMetadata({
  searchParams,
}: {
  searchParams: SearchParams;
}): Promise<Metadata> {
  const search = toSearchParams(await searchParams).get("q");
  const t = await getT("catalog");
  return { title: search ? t("resultsFor", { search }) : t("search"), robots: { index: false } };
}

export default async function Page({
  searchParams,
}: Readonly<{
  searchParams: SearchParams;
}>) {
  const t = await getT("catalog");
  const params = toSearchParams(await searchParams);
  const search = params.get("q") ?? "";
  const page = parsePositive(params.get("page"), 1);
  const limit = parsePositive(params.get("limit"), DEFAULT_PAGE_SIZE);
  params.delete("page");
  params.delete("limit");
  const query = params.toString();

  const response = await fetch(getBackendUrl(`/api/part?${query}&page=${page}&limit=${limit}`));

  if (!response.ok) return notFound();

  const data = (await response.json()) as {
    total: number;
    list: Part.BasicInfo[];
  };

  const lastPage = countPages(data.total, limit);
  if (page > lastPage) redirect(pageHref("/search", query, lastPage, limit));

  return (
    <div className="w-full space-y-6">
      <PageHeader
        title={search ? t("resultsFor", { search }) : t("search")}
        description={t("resultCount", { count: data.total })}
      />
      <div className="max-w-2xl">
        <SearchBar key={search} q={search} />
      </div>
      {data.total === 0 && <NoResults search={search} />}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-5">
        {data.list.map((item) => (
          <PartPanel item={item} key={item.id} />
        ))}
      </div>
      <ServerTablePagination
        pathname="/search"
        query={query}
        page={page}
        pageSize={limit}
        total={data.total}
        entryLabel={t("results")}
      />
    </div>
  );
}

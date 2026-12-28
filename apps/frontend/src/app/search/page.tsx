import type { Metadata } from "next";

import Part from "@pc-builder/shared/part";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { ServerTablePagination } from "@/components/ui/Table";
import { ArticleSection } from "@/features/article/ArticleSection";
import { searchArticles } from "@/features/article/server";
import { NoResults } from "@/features/part/components/catalog/NoResults";
import PartPanel from "@/features/part/components/catalog/PartPanel";
import { findPages } from "@/features/search/server";
import { getT } from "@/i18n/server";
import { PageHeader } from "@/layout/Page";
import { SearchBar } from "@/layout/SearchBar";
import { SurfaceLink } from "@/ui/Surface";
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

  const [response, pages, articles] = await Promise.all([
    fetch(getBackendUrl(`/api/part?${query}&page=${page}&limit=${limit}`)),
    page === 1 ? findPages(search) : [],
    searchArticles(page === 1 ? search : ""),
  ]);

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
        description={
          <>
            {(data.total > 0 || articles.total === 0) && t("resultCount", { count: data.total })}
            {data.total > 0 && articles.total > 0 && " · "}
            {articles.total > 0 && (
              // The articles are below a long list of parts.
              <a href="#articles" className="text-accent-link hover:underline">
                {t("articleCount", { count: articles.total })}
              </a>
            )}
          </>
        }
      />
      <div className="max-w-2xl">
        <SearchBar key={search} q={search} />
      </div>
      {pages.length > 0 && (
        <ul className="flex flex-wrap gap-4">
          {pages.map((found) => (
            <li key={found.href}>
              <SurfaceLink href={found.href} className="block px-5 py-3">
                <span className="block font-bold group-hover:text-accent-link">
                  {found.name} &rarr;
                </span>
                <span className="text-sm text-text/70">
                  {found.kind === "series"
                    ? t("seriesPage", { brand: found.brand })
                    : t(found.kind === "brand" ? "brandPage" : "shopPage")}
                </span>
              </SurfaceLink>
            </li>
          ))}
        </ul>
      )}
      {data.total + pages.length + articles.total === 0 && <NoResults search={search} />}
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
      <ArticleSection
        id="articles"
        title={t("articles")}
        articles={articles.list}
        action={
          articles.total > articles.list.length && (
            <Link
              href={`/article?${new URLSearchParams({ q: search.trim() })}`}
              className="shrink-0 text-sm font-semibold text-accent-link hover:underline"
            >
              {t("seeAll")}
              <span className="sr-only"> {t("articleCount", { count: articles.total })}</span>{" "}
              &rarr;
            </Link>
          )
        }
      />
    </div>
  );
}

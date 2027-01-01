import type { Metadata } from "next";

import { MAX_TAGS, normalizeTag } from "@pc-builder/shared/article";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ArticleFilters } from "@/features/article/components/ArticleFilters";
import { ArticleIndex } from "@/features/article/components/ArticleIndex";
import { ArticleListFilter, getArticleLists, SearchParams } from "@/features/article/server";
import { getT } from "@/i18n/server";
import { DEFAULT_PAGE_SIZE, parsePositive, toSearchParams } from "@/utils/paging";

type Props = { searchParams: Promise<SearchParams> };

function parseFilters(searchParams: SearchParams) {
  const params = toSearchParams(searchParams);
  const q = params.get("q")?.trim() ?? "";
  const topics = Array.from(
    new Set(
      params
        .getAll("topic")
        .map((value) => value.trim())
        .filter(Boolean)
    )
  ).slice(0, MAX_TAGS);
  const tags = Array.from(new Set(params.getAll("tag").map(normalizeTag).filter(Boolean))).slice(
    0,
    MAX_TAGS
  );
  const limit = parsePositive(params.get("limit"), DEFAULT_PAGE_SIZE);
  return { q, topics, tags, limit };
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { q, topics, tags } = parseFilters(await searchParams);
  if (q) {
    const title = (await getT("catalog"))("articlesFor", { search: q });
    return { title, robots: { index: false } };
  }

  const t = await getT("article");
  if (topics.length > 0 || tags.length > 0) {
    return { title: t("title"), description: t("text"), robots: { index: false } };
  }
  return { title: t("title"), description: t("text") };
}

export default async function ArticleIndexPage({ searchParams }: Props) {
  const [t, searchText] = await Promise.all([getT("article"), getT("catalog")]);
  const params = await searchParams;
  const { q, topics, tags, limit } = parseFilters(params);

  const filter: ArticleListFilter = {};
  if (q) filter.q = q;
  if (topics.length > 0) filter.topic = topics;
  if (tags.length > 0) filter.tag = tags;

  const lists = await getArticleLists("/article", params, filter);
  if (!lists) return notFound();

  const hasFacetFilter = topics.length > 0 || tags.length > 0;
  const hasFilter = Boolean(q) || hasFacetFilter;

  const empty = hasFacetFilter
    ? {
        title: q ? searchText("noArticle", { search: q }) : t("noMatch"),
        description: q ? searchText("noArticleText") : t("noMatchText"),
        actionLabel: t("clearFilters"),
        actionHref: "/article",
        showAction: true,
      }
    : {
        title: q ? searchText("noArticle", { search: q }) : t("none"),
        description: q ? searchText("noArticleText") : t("noneText"),
        actionLabel: q ? "Write an article" : "Create the first article",
      };

  return (
    <ArticleIndex
      title={q ? searchText("articlesFor", { search: q }) : t("title")}
      description={
        hasFilter ? (
          <>
            {searchText("articleCount", { count: lists.paging.total })} ·{" "}
            <Link href="/article" className="text-accent-link hover:underline">
              {searchText("allArticles")}
            </Link>
          </>
        ) : (
          t("text")
        )
      }
      filters={<ArticleFilters topics={topics} tags={tags} q={q || undefined} limit={limit} />}
      articles={lists.articles}
      drafts={lists.drafts}
      paging={lists.paging}
      newHref={lists.isEditor ? "/article/new" : undefined}
      empty={empty}
    />
  );
}

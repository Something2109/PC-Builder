import type { Metadata } from "next";

import Link from "next/link";
import { notFound } from "next/navigation";

import { ArticleIndex } from "@/features/article/components/ArticleIndex";
import { getArticleLists, SearchParams } from "@/features/article/server";
import { getT } from "@/i18n/server";
import { toSearchParams } from "@/utils/paging";

type Props = { searchParams: Promise<SearchParams> };

const searchOf = (params: SearchParams) => toSearchParams(params).get("q")?.trim() ?? "";

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const search = searchOf(await searchParams);
  if (search) {
    const title = (await getT("catalog"))("articlesFor", { search });
    return { title, robots: { index: false } };
  }

  const t = await getT("article");
  return { title: t("title"), description: t("text") };
}

export default async function ArticleIndexPage({ searchParams }: Props) {
  const [t, searchText] = await Promise.all([getT("article"), getT("catalog")]);
  const params = await searchParams;
  const search = searchOf(params);
  const lists = await getArticleLists("/article", params, search ? { q: search } : {});
  if (!lists) return notFound();

  return (
    <ArticleIndex
      title={search ? searchText("articlesFor", { search }) : t("title")}
      description={
        search ? (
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
      articles={lists.articles}
      drafts={lists.drafts}
      paging={lists.paging}
      newHref={lists.isEditor ? "/article/new" : undefined}
      empty={{
        title: search ? searchText("noArticle", { search }) : t("none"),
        description: search ? searchText("noArticleText") : t("noneText"),
        actionLabel: search ? "Write an article" : "Create the first article",
      }}
    />
  );
}

import type { Metadata } from "next";

import { notFound } from "next/navigation";

import { ArticleIndex } from "@/features/article/components/ArticleIndex";
import { getArticleLists, SearchParams } from "@/features/article/server";
import { getT } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT("article");
  return { title: t("title"), description: t("text") };
}

export default async function ArticleIndexPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const t = await getT("article");
  const lists = await getArticleLists("/article", await searchParams);
  if (!lists) return notFound();

  return (
    <ArticleIndex
      title={t("title")}
      description={t("text")}
      articles={lists.articles}
      drafts={lists.drafts}
      paging={lists.paging}
      newHref={lists.isEditor ? "/article/new" : undefined}
      empty={{
        title: t("none"),
        description: t("noneText"),
        actionLabel: "Create the first article",
      }}
    />
  );
}

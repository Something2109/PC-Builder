import type { Metadata } from "next";

import { notFound } from "next/navigation";

import { ArticleIndex } from "@/features/article/components/ArticleIndex";
import { getArticleLists } from "@/features/article/server";
import { getT } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT("article");
  return { title: t("title"), description: t("text") };
}

export default async function ArticleIndexPage() {
  const t = await getT("article");
  const lists = await getArticleLists();
  if (!lists) return notFound();

  return (
    <ArticleIndex
      title={t("title")}
      description={t("text")}
      articles={lists.articles}
      drafts={lists.drafts}
      newHref={lists.isEditor ? "/article/new" : undefined}
      empty={{
        title: t("none"),
        description: t("noneText"),
        actionLabel: "Create the first article",
      }}
    />
  );
}

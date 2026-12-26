import type { Metadata } from "next";

import { notFound } from "next/navigation";

import { ArticleIndex } from "@/features/article/components/ArticleIndex";
import { getArticleLists } from "@/features/article/server";

export const metadata: Metadata = {
  title: "Introductions & Guides",
  description: "PC build guides, hardware reviews and shared experience.",
};

export default async function ArticleIndexPage() {
  const lists = await getArticleLists();
  if (!lists) return notFound();

  return (
    <ArticleIndex
      title="Introductions & Guides"
      description="PC build guides, hardware reviews and shared experience."
      articles={lists.articles}
      drafts={lists.drafts}
      newHref={lists.isEditor ? "/article/new" : undefined}
      empty={{
        title: "No articles yet",
        description: "New articles will appear here when published.",
        actionLabel: "Create the first article",
      }}
    />
  );
}

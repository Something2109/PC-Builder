import type { Metadata } from "next";

import { Summary } from "@pc-builder/shared/article";
import { notFound } from "next/navigation";

import { ArticleIndex } from "@/features/article/components/ArticleIndex";
import { verifyToken } from "@/features/auth/server";
import { getBackendUrl } from "@/utils/api";

export const metadata: Metadata = {
  title: "Introductions & Guides",
  description: "PC build guides, hardware reviews and shared experience.",
};

export default async function ArticleIndexPage() {
  const response = await fetch(getBackendUrl("/api/article"), {
    cache: "no-store",
  });

  if (!response.ok) return notFound();

  const articleSummaries = (await response.json()) as Summary[];

  // Only the signed in users can write.
  const user = await verifyToken();

  return (
    <ArticleIndex
      title="Introductions & Guides"
      description="PC build guides, hardware reviews and shared experience."
      articles={articleSummaries}
      newHref={user ? "/article/new" : undefined}
      empty={{
        title: "No articles yet",
        description: "New articles will appear here when published.",
        actionLabel: "Create the first article",
      }}
    />
  );
}

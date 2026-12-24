import { Summary } from "@pc-builder/shared/article";
import { notFound } from "next/navigation";

import { ArticleIndex } from "@/features/article/components/ArticleIndex";
import { verifyToken } from "@/features/auth/server";
import { getBackendUrl } from "@/utils/api";

export default async function TopicPage({ params }: { params: Promise<{ topic: string }> }) {
  const { topic } = await params;
  const query = new URLSearchParams({ topic });
  const response = await fetch(getBackendUrl(`/api/article?${query}`), {
    cache: "no-store",
  });

  if (!response.ok) return notFound();

  const articleSummaries = (await response.json()) as Summary[];

  // Only the signed in users can write.
  const user = await verifyToken();

  return (
    <ArticleIndex
      title={<span className="capitalize">{topic}</span>}
      description={`Tutorials and articles about the ${topic} topic.`}
      articles={articleSummaries}
      newHref={user ? `/article/new?${query}` : undefined}
    />
  );
}

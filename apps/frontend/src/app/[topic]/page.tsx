import type { Metadata } from "next";

import { notFound } from "next/navigation";

import { ArticleIndex } from "@/features/article/components/ArticleIndex";
import { getArticleLists } from "@/features/article/server";
import { isTopic } from "@/utils/topics";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ topic: string }>;
}): Promise<Metadata> {
  const { topic } = await params;
  if (!isTopic(topic)) return { title: "Page not found" };

  return {
    title: topic.charAt(0).toUpperCase() + topic.slice(1),
    description: `Tutorials and articles about the ${topic} topic.`,
  };
}

export default async function TopicPage({ params }: { params: Promise<{ topic: string }> }) {
  const { topic } = await params;
  const lists = await getArticleLists({ topic });
  if (!lists) return notFound();

  return (
    <ArticleIndex
      title={<span className="capitalize">{topic}</span>}
      description={`Tutorials and articles about the ${topic} topic.`}
      articles={lists.articles}
      drafts={lists.drafts}
      newHref={lists.isEditor ? `/article/new?${new URLSearchParams({ topic })}` : undefined}
    />
  );
}

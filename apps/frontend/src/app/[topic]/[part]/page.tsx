import type { Metadata } from "next";

import { Products } from "@pc-builder/shared/part";
import { Label } from "@pc-builder/shared/part/product";
import { notFound } from "next/navigation";

import { ArticleIndex } from "@/features/article/components/ArticleIndex";
import { getArticleLists } from "@/features/article/server";
import { isTopic } from "@/utils/topics";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ topic: string; part: Products }>;
}): Promise<Metadata> {
  const { topic, part } = await params;
  return { title: isTopic(topic) && Label[part] ? `${Label[part]} ${topic}` : "Page not found" };
}

export default async function PartTopicPage({
  params,
}: {
  params: Promise<{ topic: string; part: Products }>;
}) {
  const { topic, part } = await params;

  // Validate that the part is a valid product type
  if (!Object.values(Products).includes(part as Products)) {
    return notFound();
  }

  const lists = await getArticleLists({ topic, part });
  if (!lists) return notFound();

  return (
    <ArticleIndex
      title={<span className="capitalize">{`${Label[part]} ${topic}`}</span>}
      description={`Articles on assembling, configuring and optimizing the ${Label[part]}.`}
      articles={lists.articles}
      drafts={lists.drafts}
      newHref={lists.isEditor ? `/article/new?${new URLSearchParams({ topic, part })}` : undefined}
      empty={{
        title: `There isn't any article about ${Label[part]} under ${topic} yet.`,
        description: "Please come back later or contribute a new article.",
        actionLabel: "Write your first article",
      }}
    />
  );
}

import type { Metadata } from "next";

import { Summary } from "@pc-builder/shared/article";
import { Products } from "@pc-builder/shared/part";
import { Label } from "@pc-builder/shared/part/product";
import { notFound } from "next/navigation";

import { ArticleIndex } from "@/features/article/components/ArticleIndex";
import { verifyToken } from "@/features/auth/server";
import { getBackendUrl } from "@/utils/api";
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

  const query = new URLSearchParams({ topic, part });
  const response = await fetch(getBackendUrl(`/api/article?${query}`), {
    cache: "no-store",
  });

  if (!response.ok) return notFound();

  const articleSummaries = (await response.json()) as Summary[];

  // Only the signed in users can write.
  const user = await verifyToken();

  return (
    <ArticleIndex
      title={<span className="capitalize">{`${Label[part]} ${topic}`}</span>}
      description={`Articles on assembling, configuring and optimizing the ${Label[part]}.`}
      articles={articleSummaries}
      newHref={user ? `/article/new?${query}` : undefined}
      empty={{
        title: `There isn't any article about ${Label[part]} under ${topic} yet.`,
        description: "Please come back later or contribute a new article.",
        actionLabel: "Write your first article",
      }}
    />
  );
}

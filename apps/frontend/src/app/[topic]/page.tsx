import type { Metadata } from "next";

import { notFound } from "next/navigation";

import { ArticleIndex } from "@/features/article/components/ArticleIndex";
import { getArticleLists, SearchParams } from "@/features/article/server";
import { getT } from "@/i18n/server";
import { isTopic } from "@/utils/topics";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ topic: string }>;
}): Promise<Metadata> {
  const { topic } = await params;
  if (!isTopic(topic)) return { title: (await getT("ui"))("notFoundTitle") };

  const t = await getT("article");
  const name = t(topic);

  return {
    title: name.charAt(0).toUpperCase() + name.slice(1),
    description: t("topicText", { topic: name }),
  };
}

export default async function TopicPage({
  params,
  searchParams,
}: {
  params: Promise<{ topic: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const { topic } = await params;
  if (!isTopic(topic)) return notFound();

  const lists = await getArticleLists(`/${topic}`, await searchParams, { topic });
  if (!lists) return notFound();

  const t = await getT("article");
  const name = t(topic);

  return (
    <ArticleIndex
      title={<span className="capitalize lang-vi:normal-case">{name}</span>}
      description={t("topicText", { topic: name })}
      articles={lists.articles}
      drafts={lists.drafts}
      paging={lists.paging}
      newHref={lists.isEditor ? `/article/new?${new URLSearchParams({ topic })}` : undefined}
    />
  );
}

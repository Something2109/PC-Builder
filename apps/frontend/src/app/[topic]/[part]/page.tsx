import type { Metadata } from "next";

import { Products } from "@pc-builder/shared/part";
import { Label } from "@pc-builder/shared/part/product";
import { notFound } from "next/navigation";

import { ArticleIndex } from "@/features/article/components/ArticleIndex";
import { getArticleLists, SearchParams } from "@/features/article/server";
import { getLabels, getT } from "@/i18n/server";
import { isTopic } from "@/utils/topics";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ topic: string; part: Products }>;
}): Promise<Metadata> {
  const { topic, part } = await params;
  if (!isTopic(topic) || !Label[part]) return { title: (await getT("ui"))("notFoundTitle") };

  const [t, label] = await Promise.all([getT("article"), getLabels()]);
  return { title: t("productTopic", { product: label.inline(Label[part]), topic: t(topic) }) };
}

export default async function PartTopicPage({
  params,
  searchParams,
}: {
  params: Promise<{ topic: string; part: Products }>;
  searchParams: Promise<SearchParams>;
}) {
  const { topic, part } = await params;

  // Validate that the part is a valid product type
  if (!Object.values(Products).includes(part as Products)) {
    return notFound();
  }

  const lists = await getArticleLists(`/${topic}/${part}`, await searchParams, { topic, part });
  if (!lists || !isTopic(topic)) return notFound();

  const [t, label] = await Promise.all([getT("article"), getLabels()]);
  const names = { product: label.inline(Label[part]), topic: t(topic) };

  return (
    <ArticleIndex
      title={<span className="capitalize lang-vi:normal-case">{t("productTopic", names)}</span>}
      description={t("productTopicText", { product: names.product })}
      articles={lists.articles}
      drafts={lists.drafts}
      paging={lists.paging}
      newHref={lists.isEditor ? `/article/new?${new URLSearchParams({ topic, part })}` : undefined}
      empty={{
        title: t("noneForProduct", names),
        description: t("comeBack"),
        actionLabel: "Write your first article",
      }}
    />
  );
}

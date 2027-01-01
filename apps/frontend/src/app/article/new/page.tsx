import type { Metadata } from "next";

import { Article, ArticleStatus } from "@pc-builder/shared/article";
import { EditorRoles } from "@pc-builder/shared/user";
import React from "react";

import { NewArticleClient } from "@/features/article/components/editor/NewArticleClient";
import { AuthRole } from "@/features/auth";
import { isTopic } from "@/utils/topics";

export const metadata: Metadata = {
  title: "New article",
};

export default async function NewArticlePage({
  searchParams,
}: {
  searchParams: Promise<{ topic?: string; part?: string }>;
}) {
  const { topic, part } = await searchParams;

  const defaultArticle: Article = {
    id: "",
    slug: "",
    title: "",
    author: "",
    standfirst: "",
    createdAt: new Date(),
    content: [],
    status: ArticleStatus.Draft,
    topic: topic && isTopic(topic) ? [topic] : [],
    part: part ? [part] : [],
    tag: [],
    views: 0,
  };

  return (
    <AuthRole roles={EditorRoles}>
      <div className="w-full min-h-screen px-4 md:px-8 py-6">
        <h1 className="text-2xl font-bold text-text mb-6 border-b pb-3">Create New Article</h1>
        <NewArticleClient defaultArticle={defaultArticle} />
      </div>
    </AuthRole>
  );
}

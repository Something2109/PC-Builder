import type { Metadata } from "next";

import { Article } from "@pc-builder/shared/article";
import { EditorRoles } from "@pc-builder/shared/user";
import { notFound } from "next/navigation";
import { cache } from "react";

import { ArticleComponent } from "@/features/article/components/Article";
import { authHeaders, verifyToken } from "@/features/auth/server";
import { getT } from "@/i18n/server";
import { getBackendUrl } from "@/utils/api";

/** The article, or null. The page and its title share one request. */
const getArticle = cache(async (id: string): Promise<Article | null> => {
  // Retrieve user for admin preview authorization checks
  const user = await verifyToken();
  const isAdmin = user && EditorRoles.includes(user.role);

  const url = getBackendUrl(`/api/article/${id}${isAdmin ? "?preview=true" : ""}`);
  // The backend only honors the preview for an editor, so forward the user's token.
  const response = await fetch(url, {
    cache: "no-store",
    headers: isAdmin ? await authHeaders() : undefined,
  });

  return response.ok ? response.json() : null;
});

type Params = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const article = await getArticle((await params).id);
  if (!article) return { title: (await getT("ui"))("notFoundTitle") };
  return { title: article.title, description: article.standfirst || undefined };
}

export default async function ArticlePage({ params }: { params: Params }) {
  const data = await getArticle((await params).id);
  if (!data) return notFound();

  return (
    <div className="w-full min-h-screen py-4">
      <ArticleComponent article={data} />
    </div>
  );
}

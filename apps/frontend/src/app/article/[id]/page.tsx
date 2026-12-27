import type { Metadata } from "next";

import { Article } from "@pc-builder/shared/article";
import { EditorRoles } from "@pc-builder/shared/user";
import { notFound } from "next/navigation";
import { cache } from "react";

import { ArticleComponent } from "@/features/article/components/Article";
import { ArticleLink } from "@/features/article/components/ArticleLink";
import { getRelatedArticles } from "@/features/article/server";
import { getShareImage } from "@/features/article/utils/shareImage";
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

  const { title, author, publishedAt } = article;
  const description = article.standfirst || undefined;
  const image = getShareImage(article);
  return {
    title,
    description,
    alternates: { canonical: `/article/${encodeURIComponent(article.slug)}` },
    openGraph: {
      ...{ type: "article", siteName: "PC Builder", title, description },
      authors: [author],
      publishedTime: publishedAt ? String(publishedAt) : undefined,
      images: image ? [image] : undefined,
    },
  };
}

export default async function ArticlePage({ params }: { params: Params }) {
  const data = await getArticle((await params).id);
  if (!data) return notFound();

  const [t, related] = await Promise.all([getT("article"), getRelatedArticles(data.id)]);

  return (
    <div className="w-full min-h-screen py-4">
      <ArticleComponent article={data} />
      {related.length > 0 && (
        <section className="w-full max-w-6xl mx-auto px-1 md:px-4 space-y-4">
          <h2 className="text-2xl font-bold text-text">{t("related")}</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {related.map((summary) => (
              <ArticleLink key={summary.id} summary={summary} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

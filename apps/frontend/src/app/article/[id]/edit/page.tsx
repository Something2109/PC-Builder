import type { Metadata } from "next";

import { Article } from "@pc-builder/shared/article";
import { Roles } from "@pc-builder/shared/user";
import { notFound } from "next/navigation";
import React from "react";

import { EditArticleClient } from "@/features/article/components/editor/EditArticleClient";
import { AuthRole } from "@/features/auth";
import { authHeaders } from "@/features/auth/server";
import { getBackendUrl } from "@/utils/api";

export const metadata: Metadata = {
  title: "Edit article",
};

export default async function ArticleEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  // Retrieve with preview=true to load drafts
  // The backend only honors the preview for an editor, so forward the user's token.
  const response = await fetch(getBackendUrl(`/api/article/${id}?preview=true`), {
    cache: "no-store",
    headers: await authHeaders(),
  });

  if (!response.ok) return notFound();

  const data = (await response.json()) as Article;

  if (!data) {
    return notFound();
  }

  return (
    <AuthRole roles={[Roles.USER, Roles.ADMIN]}>
      <div className="w-full min-h-screen px-4 md:px-8 py-6">
        <EditArticleClient article={data as Article} />
      </div>
    </AuthRole>
  );
}

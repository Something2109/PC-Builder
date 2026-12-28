"use client";

import { Article, ArticleDto } from "@pc-builder/shared/article";
import React from "react";

import { useDeleteArticle } from "@/features/article/hooks/useDeleteArticle";
import { useUpdateArticle } from "@/features/article/hooks/useUpdateArticle";

import { EditableArticle } from "./EditableArticle";

interface EditArticleClientProps {
  article: Article;
}

export function EditArticleClient({ article }: EditArticleClientProps) {
  const { updateArticle, isUpdating } = useUpdateArticle();
  const { deleteArticle, isDeleting } = useDeleteArticle();

  const isSaving = isUpdating || isDeleting;

  const handleSubmit = async (payload: ArticleDto) => {
    const { updatedAt } = article;
    await updateArticle({ id: article.id, payload: { ...payload, updatedAt } });
  };

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this article?")) return false;
    await deleteArticle(article.id);
    return true;
  };

  return (
    <EditableArticle
      article={article}
      isNew={false}
      onSubmit={handleSubmit}
      onDelete={handleDelete}
      isSaving={isSaving}
    />
  );
}

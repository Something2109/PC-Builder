"use client";

import { ArticleStatus } from "@pc-builder/shared/article";
import { useRouter } from "next/navigation";
import React from "react";

import { RowWrapper } from "@/ui/Layout/FlexWrapper";

interface SubmitBarProps {
  title: string;
  /** The saved status, none for a new article. */
  status?: ArticleStatus;
  isSaving: boolean;
  onDelete?: () => void;
  onSubmit: (status: ArticleStatus) => void;
}

export function SubmitBar({ title, status, isSaving, onDelete, onSubmit }: SubmitBarProps) {
  const router = useRouter();
  // Each label says what happens to the visibility of the article.
  const isPublished = status === ArticleStatus.Published;

  return (
    <div className="fixed bottom-6 left-0 right-0 z-40 px-4">
      <div className="max-w-xl mx-auto bg-card backdrop-blur-md border border-border rounded-2xl shadow-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-text">
        <div className="flex flex-col">
          <span className="text-xs font-bold text-muted">
            {!status ? "New article" : isPublished ? "Published" : "Draft"}
          </span>
          <span className="text-sm font-semibold text-text max-w-30 truncate">
            {title || "Untitled"}
          </span>
        </div>

        <RowWrapper className="flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => router.back()}
            className="py-1.5 px-3 bg-well hover:bg-border text-sm font-semibold rounded-xl transition-colors"
          >
            Cancel
          </button>

          {status && onDelete && (
            <button
              type="button"
              onClick={onDelete}
              disabled={isSaving}
              className="py-1.5 px-3 border border-danger/30 text-danger hover:bg-danger/20 text-sm font-semibold rounded-xl transition-colors disabled:opacity-50"
            >
              Delete
            </button>
          )}

          <button
            type="button"
            onClick={() => onSubmit(ArticleStatus.Draft)}
            disabled={isSaving}
            className="py-1.5 px-4 bg-warning-solid hover:bg-warning-solid text-on-accent text-sm font-bold rounded-xl transition-colors disabled:opacity-50"
          >
            {isPublished ? "Move to Drafts" : "Save Draft"}
          </button>

          <button
            type="button"
            onClick={() => onSubmit(ArticleStatus.Published)}
            disabled={isSaving}
            className="py-1.5 px-4 bg-accent hover:bg-accent-hover text-on-accent text-sm font-bold rounded-xl transition-colors disabled:opacity-50"
          >
            {isSaving ? "Saving..." : isPublished ? "Update" : "Publish"}
          </button>
        </RowWrapper>
      </div>
    </div>
  );
}

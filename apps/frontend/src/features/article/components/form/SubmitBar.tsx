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
  /** Asks before the changes are lost. */
  canLeave?: () => boolean;
  onSubmit: (status: ArticleStatus) => void;
}

export function SubmitBar({
  title,
  status,
  isSaving,
  onDelete,
  canLeave,
  onSubmit,
}: SubmitBarProps) {
  const router = useRouter();
  // Each label says what happens to the visibility of the article.
  const isPublished = status === ArticleStatus.Published;

  return (
    <div className="fixed bottom-[max(0.5rem,env(safe-area-inset-bottom))] sm:bottom-6 left-0 lg:left-(--sidebar-width) right-0 z-40 px-2 sm:px-4">
      <div className="max-w-xl mx-auto bg-card backdrop-blur-md border border-border rounded-2xl shadow-xl p-2 sm:px-5 sm:py-3.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-text">
        <div className="hidden sm:flex flex-col">
          <span className="text-xs font-bold text-muted">
            {!status ? "New article" : isPublished ? "Published" : "Draft"}
          </span>
          <span className="text-sm font-semibold text-text max-w-30 truncate">
            {title || "Untitled"}
          </span>
        </div>

        <RowWrapper className="flex-wrap grow sm:grow-0 items-center justify-between gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => {
              if (canLeave?.() ?? true) router.back();
            }}
            className="py-1.5 px-2.5 sm:px-3 pointer-coarse:min-h-11 bg-well hover:bg-border text-sm font-semibold rounded-xl transition-colors"
          >
            Cancel
          </button>

          {status && onDelete && (
            <button
              type="button"
              onClick={onDelete}
              disabled={isSaving}
              className="py-1.5 px-2.5 sm:px-3 pointer-coarse:min-h-11 border border-danger/30 text-danger hover:bg-danger/20 text-sm font-semibold rounded-xl transition-colors disabled:opacity-50"
            >
              Delete
            </button>
          )}

          <button
            type="button"
            onClick={() => onSubmit(ArticleStatus.Draft)}
            disabled={isSaving}
            className="py-1.5 px-2.5 sm:px-4 pointer-coarse:min-h-11 bg-warning-solid hover:bg-warning-solid text-on-accent text-sm font-bold rounded-xl transition-colors disabled:opacity-50"
          >
            {isPublished ? "Move to Drafts" : "Save Draft"}
          </button>

          <button
            type="button"
            onClick={() => onSubmit(ArticleStatus.Published)}
            disabled={isSaving}
            className="py-1.5 px-2.5 sm:px-4 pointer-coarse:min-h-11 bg-accent hover:bg-accent-hover text-on-accent text-sm font-bold rounded-xl transition-colors disabled:opacity-50"
          >
            {isSaving ? "Saving..." : isPublished ? "Update" : "Publish"}
          </button>
        </RowWrapper>
      </div>
    </div>
  );
}

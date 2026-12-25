import Link from "next/link";
import React from "react";

interface EmptyStateProps {
  icon?: string;
  title?: string;
  description?: string;
  actionLabel?: string;
  actionHref?: string;
  showAction?: boolean;
}

export function EmptyState({
  icon = "📖",
  title = "There are no articles in this topic yet",
  description = "Please come back later or contribute a new article.",
  actionLabel = "Write the first article",
  actionHref,
  showAction = false,
}: EmptyStateProps) {
  return (
    <div className="surface py-24 text-center">
      <span className="text-5xl">{icon}</span>
      <h3 className="text-lg font-bold text-text mt-4">{title}</h3>
      <p className="text-sm text-muted mt-1 max-w-sm mx-auto">{description}</p>
      {showAction && actionHref && (
        <Link
          href={actionHref}
          className="inline-block mt-4 text-sm font-bold text-accent-link hover:underline"
        >
          {actionLabel} &rarr;
        </Link>
      )}
    </div>
  );
}

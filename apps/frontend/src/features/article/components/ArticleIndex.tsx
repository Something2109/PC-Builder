import { Summary } from "@pc-builder/shared/article";
import { ComponentProps, ReactNode } from "react";

import { EmptyState } from "@/components/ui/Feedback/EmptyState";
import { PageHeader } from "@/layout/Page";
import { PrimaryLink } from "@/ui/Button";

import { ArticleLink } from "./ArticleLink";

/**
 * A page listing articles.
 * @param newHref Where to write an article. Leave it out when the user cannot.
 */
export function ArticleIndex({
  title,
  description,
  articles,
  newHref,
  empty,
}: Readonly<{
  title: ReactNode;
  description: ReactNode;
  articles: Summary[];
  newHref?: string;
  empty?: Pick<ComponentProps<typeof EmptyState>, "title" | "description" | "actionLabel">;
}>) {
  return (
    <div className="w-full max-w-6xl mx-auto space-y-8">
      <PageHeader
        title={title}
        description={description}
        actions={newHref && <PrimaryLink href={newHref}>+ Write an Article</PrimaryLink>}
      />

      {articles.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {articles.map((summary) => (
            <ArticleLink key={summary.id} summary={summary} />
          ))}
        </div>
      ) : (
        <EmptyState {...empty} showAction={!!newHref} actionHref={newHref} />
      )}
    </div>
  );
}

import { Summary } from "@pc-builder/shared/article";
import { ComponentProps, ReactNode } from "react";

import { EmptyState } from "@/components/ui/Feedback/EmptyState";
import { getT } from "@/i18n/server";
import { PageHeader } from "@/layout/Page";
import { PrimaryLink } from "@/ui/Button";

import { ArticleLink } from "./ArticleLink";

/**
 * A page listing articles.
 * @param drafts The unpublished articles, for those who can edit them.
 * @param newHref Where to write an article. Leave it out when the user cannot.
 */
export async function ArticleIndex({
  title,
  description,
  articles,
  drafts = [],
  newHref,
  empty,
}: Readonly<{
  title: ReactNode;
  description: ReactNode;
  articles: Summary[];
  drafts?: Summary[];
  newHref?: string;
  empty?: Pick<ComponentProps<typeof EmptyState>, "title" | "description" | "actionLabel">;
}>) {
  const t = await getT("article");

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
        <EmptyState
          title={t("noneInTopic")}
          description={t("comeBack")}
          actionLabel="Write the first article"
          {...empty}
          showAction={!!newHref}
          actionHref={newHref}
        />
      )}

      {drafts.length > 0 && (
        <section className="space-y-4">
          <div>
            <h2 className="text-2xl font-bold text-text">Drafts ({drafts.length})</h2>
            <p className="text-muted">Only the editors can see them, until they are published.</p>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {drafts.map((summary) => (
              <ArticleLink key={summary.id} summary={summary} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

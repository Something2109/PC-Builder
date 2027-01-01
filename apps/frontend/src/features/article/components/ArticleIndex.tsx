import { Summary } from "@pc-builder/shared/article";
import { ComponentProps, ReactNode } from "react";

import { EmptyState } from "@/components/ui/Feedback/EmptyState";
import { ServerTablePagination } from "@/components/ui/Table";
import { getT } from "@/i18n/server";
import { PageHeader } from "@/layout/Page";
import { PrimaryLink } from "@/ui/Button";
import { DEFAULT_PAGE_SIZE } from "@/utils/paging";

import { ArticleLink } from "./ArticleLink";

/**
 * A page listing articles.
 * @param drafts The unpublished articles, for those who can edit them.
 * @param newHref Where to write an article. Leave it out when the user cannot.
 */
export async function ArticleIndex({
  title,
  description,
  filters,
  articles,
  drafts = [],
  paging,
  newHref,
  empty,
}: Readonly<{
  title: ReactNode;
  description: ReactNode;
  filters?: ReactNode;
  articles: Summary[];
  drafts?: Summary[];
  paging: Omit<ComponentProps<typeof ServerTablePagination>, "entryLabel">;
  newHref?: string;
  empty?: Pick<
    ComponentProps<typeof EmptyState>,
    "title" | "description" | "actionLabel" | "actionHref" | "showAction"
  >;
}>) {
  const t = await getT("article");
  const isPaged = paging.total > paging.pageSize || paging.pageSize !== DEFAULT_PAGE_SIZE;

  return (
    <div className="w-full max-w-6xl mx-auto space-y-8">
      <PageHeader
        title={title}
        description={description}
        actions={newHref && <PrimaryLink href={newHref}>+ Write an Article</PrimaryLink>}
      />

      {filters}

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
          showAction={!!newHref}
          actionHref={newHref}
          {...empty}
        />
      )}

      {isPaged && <ServerTablePagination {...paging} entryLabel={t("articles")} />}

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

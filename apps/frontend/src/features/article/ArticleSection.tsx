import { Summary } from "@pc-builder/shared/article";
import { ReactNode } from "react";

import { ArticleLink } from "./components/ArticleLink";

/**
 * Some articles in a page about something else. Nothing is drawn without any.
 * @param action What is beside the title, as a link to more of them.
 */
export function ArticleSection({
  id,
  title,
  articles,
  action,
}: Readonly<{ id?: string; title: string; articles: Summary[]; action?: ReactNode }>) {
  if (articles.length === 0) return null;

  return (
    <section id={id} aria-label={title} className="scroll-mt-24 space-y-4">
      <div className="flex items-end justify-between gap-4">
        <h2 className="text-xl font-bold text-text">{title}</h2>
        {action}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {articles.map((summary) => (
          <ArticleLink key={summary.id} summary={summary} />
        ))}
      </div>
    </section>
  );
}

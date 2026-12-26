import { ArticleStatus, Summary } from "@pc-builder/shared/article";
import { EditorRoles } from "@pc-builder/shared/user";

import { authHeaders, verifyToken } from "@/features/auth/server";
import { getBackendUrl } from "@/utils/api";

/**
 * The articles of a page: the published ones, and the drafts for those who can edit them.
 * @param filter Only the articles of this topic, and of this part.
 * @returns null when the articles cannot be read.
 */
export async function getArticleLists(filter: { topic?: string; part?: string } = {}) {
  const user = await verifyToken();
  const isEditor = !!user && EditorRoles.includes(user.role);

  const list = async (status: ArticleStatus): Promise<Summary[] | null> => {
    const query = new URLSearchParams({ ...filter, status });
    const response = await fetch(getBackendUrl(`/api/article?${query}`), {
      cache: "no-store",
      headers: status === ArticleStatus.Draft ? await authHeaders() : undefined,
    });
    if (!response.ok) console.error(`Failed to list the ${status} articles: ${response.status}`);
    return response.ok ? response.json() : null;
  };

  const [articles, drafts] = await Promise.all([
    list(ArticleStatus.Published),
    isEditor ? list(ArticleStatus.Draft) : [],
  ]);

  return articles && { articles, drafts: drafts ?? [], isEditor };
}

import { Payload } from "@pc-builder/shared/API";
import { ArticleStatus, Summary } from "@pc-builder/shared/article";
import { EditorRoles } from "@pc-builder/shared/user";
import { redirect } from "next/navigation";

import { authHeaders, verifyToken } from "@/features/auth/server";
import { getBackendUrl } from "@/utils/api";
import {
  countPages,
  DEFAULT_PAGE_SIZE,
  pageHref,
  parsePositive,
  toSearchParams,
} from "@/utils/paging";

/** The drafts are drawn together, on the first page. */
const MAX_DRAFTS = 1000;
/** The articles shown in a page about something else. */
const MAX_SHOWN = 4;

export type SearchParams = Record<string, string | string[] | undefined>;

/**
 * The articles of a page: the published ones, and the drafts for those who can edit them.
 * @param pathname The address of the list.
 * @param searchParams The page to show, from the address.
 * @param filter Only the articles of this topic, of this part, and with these words.
 * @returns null when the articles cannot be read.
 */
export async function getArticleLists(
  pathname: string,
  searchParams: SearchParams,
  filter: { topic?: string; part?: string; q?: string } = {}
) {
  const params = toSearchParams(searchParams);
  const page = parsePositive(params.get("page"), 1);
  const pageSize = parsePositive(params.get("limit"), DEFAULT_PAGE_SIZE);

  const search = new URLSearchParams(filter.q ? { q: filter.q } : {}).toString();

  const user = await verifyToken();
  const isEditor = !!user && EditorRoles.includes(user.role);

  const list = async (status: ArticleStatus, page: number, limit: number) => {
    const query = new URLSearchParams({
      ...{ ...filter, status },
      ...{ page: String(page), limit: String(limit) },
    });
    const response = await fetch(getBackendUrl(`/api/article?${query}`), {
      cache: "no-store",
      headers: status === ArticleStatus.Draft ? await authHeaders() : undefined,
    });
    if (!response.ok) console.error(`Failed to list the ${status} articles: ${response.status}`);
    return response.ok ? ((await response.json()) as Payload<Summary>) : null;
  };

  const [articles, drafts] = await Promise.all([
    list(ArticleStatus.Published, page, pageSize),
    isEditor && page === 1 ? list(ArticleStatus.Draft, 1, MAX_DRAFTS) : null,
  ]);
  if (!articles) return null;

  const { total } = articles;
  const lastPage = countPages(total, pageSize);
  if (page > lastPage) redirect(pageHref(pathname, search, lastPage, pageSize));

  return {
    articles: articles.list,
    drafts: drafts?.list ?? [],
    isEditor,
    paging: { pathname, query: search, page, pageSize, total },
  };
}

/** The first published articles of a filter, or null when they cannot be read. */
async function getFirstArticles(
  filter: Record<string, string>,
  init: RequestInit
): Promise<Payload<Summary> | null> {
  const query = new URLSearchParams({
    ...filter,
    ...{ status: ArticleStatus.Published, page: "1", limit: String(MAX_SHOWN) },
  });
  try {
    const response = await fetch(getBackendUrl(`/api/article?${query}`), init);
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}

/** The first articles with the searched words, and how many there are. */
export async function searchArticles(search: string): Promise<Payload<Summary>> {
  const q = search.trim();
  const found = q ? await getFirstArticles({ q }, { cache: "no-store" }) : null;
  return found ?? { total: 0, list: [] };
}

/** The first articles about a kind of part. */
export async function getPartArticles(part: string): Promise<Summary[]> {
  return (await getFirstArticles({ part }, { next: { revalidate: 60 } }))?.list ?? [];
}

/** The articles to read after this one. The page is still useful without them. */
export async function getRelatedArticles(id: string): Promise<Summary[]> {
  try {
    const response = await fetch(getBackendUrl(`/api/article/${id}/related`), {
      next: { revalidate: 60 },
    });
    return response.ok ? await response.json() : [];
  } catch {
    return [];
  }
}

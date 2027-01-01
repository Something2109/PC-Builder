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

export type ArticleListFilter = {
  topic?: string | string[];
  tag?: string | string[];
  part?: string;
  q?: string;
};

function appendValues(params: URLSearchParams, key: string, value?: string | string[]) {
  for (const item of [value ?? []].flat()) {
    if (item) params.append(key, item);
  }
}

/**
 * The articles of a page: the published ones, and the drafts for those who can edit them.
 * @param pathname The address of the list.
 * @param searchParams The page to show, from the address.
 * @param filter Only the articles matching these topics, tags, part, and words.
 * @returns null when the articles cannot be read.
 */
export async function getArticleLists(
  pathname: string,
  searchParams: SearchParams,
  filter: ArticleListFilter = {}
) {
  const params = toSearchParams(searchParams);
  const page = parsePositive(params.get("page"), 1);
  const pageSize = parsePositive(params.get("limit"), DEFAULT_PAGE_SIZE);

  const pagingParams = new URLSearchParams();
  if (filter.q) pagingParams.set("q", filter.q);
  if (params.has("topic")) appendValues(pagingParams, "topic", filter.topic);
  if (params.has("tag")) appendValues(pagingParams, "tag", filter.tag);
  const search = pagingParams.toString();

  const user = await verifyToken();
  const isEditor = !!user && EditorRoles.includes(user.role);

  const list = async (status: ArticleStatus, page: number, limit: number) => {
    const query = new URLSearchParams();
    appendValues(query, "topic", filter.topic);
    appendValues(query, "tag", filter.tag);
    if (filter.part) query.set("part", filter.part);
    if (filter.q) query.set("q", filter.q);
    query.set("status", status);
    query.set("page", String(page));
    query.set("limit", String(limit));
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

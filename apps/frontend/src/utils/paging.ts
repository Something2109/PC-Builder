export const DEFAULT_PAGE_SIZE = Number(process.env.PageSize) || 50;

/** A page number or a page size from the URL. Anything but a whole number above 0 gives the fallback. */
export function parsePositive(value: string | null | undefined, fallback: number): number {
  return value && /^[1-9]\d{0,8}$/.test(value) ? Number(value) : fallback;
}

export function countPages(total: number, limit: number): number {
  return Math.max(1, Math.ceil(total / limit));
}

/** The address of a page of a list. The first page and the usual size are left out. */
export function pageHref(
  pathname: string,
  query: URLSearchParams | string,
  page: number,
  limit: number = DEFAULT_PAGE_SIZE
): string {
  const params = new URLSearchParams(query);
  params.delete("page");
  params.delete("limit");
  if (limit !== DEFAULT_PAGE_SIZE) params.set("limit", String(limit));
  if (page > 1) params.set("page", String(page));

  const search = params.toString();
  return search ? `${pathname}?${search}` : pathname;
}

/** Next gives a repeated parameter as an array. */
export function toSearchParams(query: Record<string, string | string[] | undefined>) {
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) =>
    [value ?? []].flat().forEach((item) => params.append(key, item))
  );
  return params;
}

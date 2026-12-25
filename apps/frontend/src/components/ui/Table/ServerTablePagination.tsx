"use client";

import { useRouter } from "next/navigation";

import { countPages, pageHref } from "@/utils/paging";

import { TablePagination } from "./TablePagination";

/**
 * The pages of a list which reads its page from the URL.
 * @param query The other parameters of the list, as its filters.
 */
export function ServerTablePagination({
  pathname,
  query,
  total,
  page,
  pageSize,
  entryLabel,
}: Readonly<{
  pathname: string;
  query: string;
  total: number;
  page: number;
  pageSize: number;
  entryLabel?: string;
}>) {
  const router = useRouter();

  return (
    <TablePagination
      total={total}
      page={page}
      totalPages={countPages(total, pageSize)}
      pageSize={pageSize}
      onPageSizeChange={(size) => router.push(pageHref(pathname, query, 1, size))}
      getHref={(target) => pageHref(pathname, query, target, pageSize)}
      entryLabel={entryLabel}
    />
  );
}

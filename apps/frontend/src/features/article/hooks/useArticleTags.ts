import { NameCount } from "@pc-builder/shared/article";
import { useQuery } from "@tanstack/react-query";

import axiosInstance from "@/lib/axios";

export const articleTagsKey = (q: string) => ["articles", "tags", q] as const;

export async function fetchArticleTags(q: string): Promise<NameCount[]> {
  const response = await axiosInstance.get<NameCount[]>("/article/tags", {
    params: q ? { q } : undefined,
  });
  return response.data;
}

export function useArticleTags(search: string, enabled: boolean) {
  const q = search.trim();
  return useQuery({
    queryKey: articleTagsKey(q),
    queryFn: () => fetchArticleTags(q),
    enabled,
    staleTime: 30_000,
  });
}

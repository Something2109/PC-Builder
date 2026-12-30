import { NameCount } from "@pc-builder/shared/article";
import { useQuery } from "@tanstack/react-query";

import axiosInstance from "@/lib/axios";

export const articleTopicsKey = () => ["articles", "topics"] as const;

export async function fetchArticleTopics(): Promise<NameCount[]> {
  const response = await axiosInstance.get<NameCount[]>("/article/topics");
  return response.data;
}

export function useArticleTopics(enabled: boolean) {
  return useQuery({
    queryKey: articleTopicsKey(),
    queryFn: fetchArticleTopics,
    enabled,
    staleTime: 30_000,
  });
}

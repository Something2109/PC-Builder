import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

import axiosInstance from "@/lib/axios";

import { saveErrorMessage } from "../utils/saveError";

export function useCreateArticle() {
  const queryClient = useQueryClient();
  const router = useRouter();

  const mutation = useMutation<
    { id: string; slug?: string },
    unknown,
    { payload: unknown; queryParams?: URLSearchParams }
  >({
    mutationFn: async ({ payload, queryParams }) => {
      let url = "/article";
      if (queryParams && queryParams.toString()) {
        url += `?${queryParams.toString()}`;
      }
      const response = await axiosInstance.post(url, payload);
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["articles"] });
      router.push(`/article/${data.slug || data.id}`);
      router.refresh();
    },
    onError: (err: unknown) => {
      console.error("Failed to create article:", err);
      alert(saveErrorMessage(err, "An error occurred while creating the article."));
    },
  });

  return {
    createArticle: mutation.mutateAsync,
    isCreating: mutation.isPending,
    error: mutation.error,
  };
}

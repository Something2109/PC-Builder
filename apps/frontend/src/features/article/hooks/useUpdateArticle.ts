import { ArticleUpdate } from "@pc-builder/shared/article";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

import axiosInstance from "@/lib/axios";

import { saveErrorMessage } from "../utils/saveError";

export function useUpdateArticle() {
  const queryClient = useQueryClient();
  const router = useRouter();

  const mutation = useMutation<
    { id: string; slug?: string },
    unknown,
    { id: string; payload: ArticleUpdate }
  >({
    mutationFn: async ({ id, payload }) => {
      const response = await axiosInstance.put(`/article/${id}`, payload);
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["article", data.id] });
      queryClient.invalidateQueries({ queryKey: ["articles"] });
      router.push(`/article/${data.slug || data.id}`);
      router.refresh();
    },
    onError: (err: unknown) => {
      console.error("Failed to update article:", err);
      alert(saveErrorMessage(err, "An error occurred while saving the article."));
    },
  });

  return {
    updateArticle: mutation.mutateAsync,
    isUpdating: mutation.isPending,
    error: mutation.error,
  };
}

import { useMutation } from "@tanstack/react-query";
import axios from "axios";

import { uploadFile } from "@/features/article/components/utils";

export function useImageUpload() {
  const uploadMutation = useMutation<string, unknown, File>({ mutationFn: uploadFile });

  const upload = (file: File) => uploadMutation.mutateAsync(file);

  let errorMsg: string | null = null;
  if (uploadMutation.error) {
    const err = uploadMutation.error;
    if (axios.isAxiosError(err)) {
      errorMsg = err.response?.data?.message || err.message || "Failed to upload image";
    } else if (err instanceof Error) {
      errorMsg = err.message;
    } else {
      errorMsg = "Failed to upload image";
    }
  }

  return {
    upload,
    isUploading: uploadMutation.isPending,
    error: errorMsg,
  };
}

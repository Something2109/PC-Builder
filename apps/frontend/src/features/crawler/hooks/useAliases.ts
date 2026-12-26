import * as API from "@pc-builder/shared/API";
import { AliasRecord, LearnerLogRecord } from "@pc-builder/shared/part";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import axios from "axios";

import { Notice } from "@/hooks/useNotice";
import axiosInstance from "@/lib/axios";

export type AliasQuery = API.PageOptions & { product?: string; alias?: string };
export type LogQuery = API.PageOptions & { status?: string };

/** The target of a raw key, and the key itself. */
export type AliasValue = Pick<AliasRecord, "product" | "info" | "attribute" | "alias">;

type Notify = (type: Notice["type"], message: string) => void;

const ALIASES_KEY = "aliases";
const LOGS_KEY = "learnerLogs";

function usePage<T, Q extends API.PageOptions>(key: string, url: string, query: Q) {
  return useQuery({
    queryKey: [key, query],
    queryFn: async () => (await axiosInstance.get<API.TablePage<T>>(url, { params: query })).data,
  });
}

export const useAliasList = (query: AliasQuery) =>
  usePage<AliasRecord, AliasQuery>(ALIASES_KEY, "/alias", query);

export const useLearnerLogs = (query: LogQuery) =>
  usePage<LearnerLogRecord, LogQuery>(LOGS_KEY, "/alias/learner/logs", query);

/** A change of the aliases: reloads the lists it touches and tells the result. */
function useAliasAction<T>(
  action: (value: T) => Promise<unknown>,
  options: { success: string; failure: string; refresh: string[]; notify: Notify }
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: action,
    onSuccess: () => {
      options.refresh.forEach((key) => queryClient.invalidateQueries({ queryKey: [key] }));
      options.notify("success", options.success);
    },
    onError: (error) => {
      const message = axios.isAxiosError(error) ? error.response?.data?.message : undefined;
      options.notify("error", typeof message === "string" ? message : options.failure);
    },
  });
}

export function useSaveAlias(notify: Notify) {
  return useAliasAction(
    ({ id, ...value }: AliasValue & { id?: number }) =>
      id ? axiosInstance.put(`/alias/${id}`, value) : axiosInstance.post("/alias", value),
    {
      success: "Alias saved successfully!",
      failure: "Failed to save alias.",
      refresh: [ALIASES_KEY],
      notify,
    }
  );
}

export function useDeleteAlias(notify: Notify) {
  return useAliasAction((id: number) => axiosInstance.delete(`/alias/${id}`), {
    success: "Alias deleted successfully!",
    failure: "Failed to delete alias.",
    refresh: [ALIASES_KEY],
    notify,
  });
}

export function useReviewLog(notify: Notify) {
  return useAliasAction(
    ({ id, verdict }: { id: number; verdict: "approve" | "reject" }) =>
      axiosInstance.post(`/alias/learner/logs/${id}/${verdict}`),
    {
      success: "Learner log reviewed!",
      failure: "Failed to review log.",
      refresh: [LOGS_KEY, ALIASES_KEY],
      notify,
    }
  );
}

import * as API from "@pc-builder/shared/API";
import {
  MatchStatus,
  RetailDecision,
  RetailProductRecord,
} from "@pc-builder/shared/retailer/Product";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { Notice } from "@/hooks/useNotice";
import axiosInstance from "@/lib/axios";

export type RetailListQuery = { page: number; status?: MatchStatus; name?: string };

type Notify = (type: Notice["type"], message: string) => void;

const RETAIL_KEY = "retail";
const PAGE_SIZE = 10;

export const useRetailProducts = (query: RetailListQuery) =>
  useQuery({
    queryKey: [RETAIL_KEY, query],
    queryFn: async () =>
      (
        await axiosInstance.get<API.TablePage<RetailProductRecord>>("/retail", {
          params: { ...query, limit: PAGE_SIZE },
        })
      ).data,
    placeholderData: keepPreviousData,
  });

export function useRetailDecision(notify: Notify) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (decision: RetailDecision) => axiosInstance.post("/retail/decision", decision),
    onSuccess: () => {
      notify("success", "Answer saved.");
      return queryClient.invalidateQueries({ queryKey: [RETAIL_KEY] });
    },
    onError: () => notify("error", "Failed to save the answer."),
  });
}

export function useRematch(notify: Notify) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () =>
      (await axiosInstance.post<{ checked: number; changed: number }>("/retail/rematch")).data,
    onSuccess: ({ checked, changed }) => {
      notify("success", `Checked ${checked} products, ${changed} changed.`);
      return queryClient.invalidateQueries({ queryKey: [RETAIL_KEY] });
    },
    onError: () => notify("error", "Failed to match the products again."),
  });
}

import * as API from "@pc-builder/shared/API";
import {
  IMPORT_BATCH,
  MatchStatus,
  RetailDecision,
  RetailImportItem,
  RetailImportResult,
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

/** Send a list of prices, in batches. Sending it again after a failure is safe. */
export function useRetailImport(notify: Notify) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (items: RetailImportItem[]) => {
      const total: Partial<RetailImportResult> = {};
      for (let start = 0; start < items.length; start += IMPORT_BATCH) {
        const { data } = await axiosInstance.post<RetailImportResult>("/retail/import", {
          items: items.slice(start, start + IMPORT_BATCH),
        });
        for (const status of Object.values(MatchStatus)) {
          total[status] = (total[status] ?? 0) + data[status];
        }
      }
      return total as RetailImportResult;
    },
    onError: () => notify("error", "The import stopped. Import the same file again to finish it."),
    // Also after a failure: the first batches may be saved.
    onSettled: () => queryClient.invalidateQueries({ queryKey: [RETAIL_KEY] }),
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

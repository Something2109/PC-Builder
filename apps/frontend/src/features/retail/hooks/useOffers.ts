import { MAX_OFFER_PARTS, RetailOffers } from "@pc-builder/shared/retailer/Product";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

import axiosInstance from "@/lib/axios";

async function fetchOffers(ids: string[]): Promise<RetailOffers> {
  const batches: string[][] = [];
  for (let i = 0; i < ids.length; i += MAX_OFFER_PARTS) {
    batches.push(ids.slice(i, i + MAX_OFFER_PARTS));
  }

  const answers = await Promise.all(
    batches.map((parts) =>
      axiosInstance.get<RetailOffers>("/retail/offers", { params: { parts: parts.join(",") } })
    )
  );
  return Object.assign({}, ...answers.map(({ data }) => data));
}

export type OffersState = {
  offers: RetailOffers;
  /** The offers of some parts are still to come. */
  pending: boolean;
  failed: boolean;
};

/** Where the parts are sold. */
export function useOffers(partIds: string[]): OffersState {
  const ids = [...new Set(partIds)].sort();

  const { data, isPending, isPlaceholderData, isError } = useQuery({
    queryKey: ["offers", ids],
    queryFn: () => fetchOffers(ids),
    enabled: ids.length > 0,
    // The known prices stay on screen when a part is added.
    placeholderData: keepPreviousData,
  });

  return {
    offers: data ?? {},
    pending: ids.length > 0 && (isPending || isPlaceholderData),
    failed: isError,
  };
}

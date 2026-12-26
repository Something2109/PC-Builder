import * as API from "@pc-builder/shared/API";
import { findShop, Shop, ShopPart, ShopSummary } from "@pc-builder/shared/retailer/shops";
import { cache } from "react";

import { loadFresh } from "@/utils/load";

const SHOPS = "/api/retail/shops";

export type ShopInStock = Shop & ShopSummary & { total: number };

/** The shops with what they have in stock. */
export const getShops = cache(async (): Promise<ShopInStock[]> => {
  const summaries = (await loadFresh<ShopSummary[]>(SHOPS)) ?? [];

  return summaries.flatMap((summary) => {
    const shop = findShop(summary.id);
    const total = summary.kinds.reduce((sum, kind) => sum + kind.total, 0);
    return shop ? [{ ...shop, ...summary, total }] : [];
  });
});

export const getShop = async (id: string) => (await getShops()).find((shop) => shop.id === id);

export const getShopParts = (id: string, query: URLSearchParams) =>
  loadFresh<API.TablePage<ShopPart>>(`${SHOPS}/${id}?${query}`);

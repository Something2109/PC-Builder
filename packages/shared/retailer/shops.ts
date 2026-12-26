import { z } from "zod";

import { Name as Products } from "../part/product";

/** `id` is the retailer of the products, made from the address of the website. */
export type Shop = { id: string; name: string; website: string };

/** The shops with a crawler. They have a page of their own. */
export const SHOPS: readonly Shop[] = [
  { id: "anphatpc", name: "An Phát PC", website: "https://www.anphatpc.com.vn" },
  { id: "gearvn", name: "GearVN", website: "https://gearvn.com" },
  { id: "hacom", name: "Hacom", website: "https://hacom.vn" },
  { id: "kccshop", name: "KCCShop", website: "https://kccshop.vn" },
  { id: "memoryzone", name: "MemoryZone", website: "https://memoryzone.com.vn" },
];

export const findShop = (id: string) => SHOPS.find((shop) => shop.id === id);

/** The name of a retailer. One which is not in the list, from a list of prices, stays as it is. */
export const shopName = (retailer: string) => findShop(retailer)?.name ?? retailer;

/** `?part=cpu` */
export const ShopPartsQuerySchema = z.object({ part: z.enum(Products).optional() });
export type ShopPartsQuery = z.infer<typeof ShopPartsQuerySchema>;

/** What a shop has in stock. Without a price there is no date. */
export type ShopSummary = {
  id: string;
  /** The date of its newest price. */
  updatedAt: string | null;
  kinds: { part: Products; total: number }[];
};

/** The cheapest product of a shop for a part. */
export type ShopPart = {
  part: { id: string; name: string; slug: string; part: Products };
  /** What the shop calls it. */
  name: string;
  price: number;
  link: string;
  updatedAt: string;
  /** How many shops have the part in stock, this one included. */
  shops: number;
  /** No shop has a lower price. */
  cheapest: boolean;
};

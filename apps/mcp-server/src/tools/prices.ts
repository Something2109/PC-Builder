import Build from "@pc-builder/shared/build";
import { MAX_BUILD_PARTS, partIds } from "@pc-builder/shared/build/saved";
import { isUUID } from "@pc-builder/shared/interface";
import Part, { Products } from "@pc-builder/shared/part";
import { PRICE_DAYS, RetailOffer, RetailOffers } from "@pc-builder/shared/retailer/Product";
import { z } from "zod";

import { apiPath, BackendClient } from "../backend/client";
import { defineTool } from "./define";
import { BuildListSchema } from "./schemas";

const CURRENCY = "VND";
const DAY = 24 * 60 * 60 * 1000;

/** Enough to compare candidates, without flooding the model with links. */
const MAX_PRICED_PARTS = 20;

const STOCK_RULE =
  `A price not read again for ${PRICE_DAYS} days counts as out of stock, ` +
  "so in_stock: false can also mean that the price is old.";

/** One request is enough: both tools take at most the 100 parts the backend allows. */
const fetchOffers = (backend: BackendClient, ids: string[]) =>
  backend.get<RetailOffers>(apiPath("retail", "offers"), { parts: [...new Set(ids)].join(",") });

/** An offer, with the age of its price: the model may not know today's date. */
const toOffer = ({ retailer, name, price, availability, updatedAt, link }: RetailOffer) => ({
  retailer,
  product_name: name,
  price,
  in_stock: availability,
  price_date: updatedAt,
  price_age_days: Math.max(0, Math.floor((Date.now() - Date.parse(updatedAt)) / DAY)),
  link,
});

/** The cheapest offer in stock. The backend sends the offers in this order. */
const bestOffer = (offers: RetailOffer[] = []) => offers.find(({ availability }) => availability);

/** The last price read, for a part no shop has now. */
const latestOffer = (offers: RetailOffer[] = []) =>
  [...offers].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))[0];

const getPartPrices = defineTool({
  name: "get_part_prices",
  title: "Get part prices",
  description:
    `Get the shops that sell 1 to ${MAX_PRICED_PARTS} parts, with the price in VND, stock, date ` +
    `and link: in stock first, then the cheapest. ${STOCK_RULE} ` +
    "Parts under out_of_stock have only such offers. Parts under no_price have no known " +
    "price at all: say so, and do not guess one.",
  inputSchema: z.object({
    ids: z
      .array(z.string().refine(isUUID, "Use the ID of the part, not its slug or name."))
      .min(1)
      .max(MAX_PRICED_PARTS)
      .describe("IDs of the parts, of any category. Slugs are not accepted"),
  }),
  handler: async ({ ids }, { backend }) => {
    const unique = [...new Set(ids)];
    const offers = await fetchOffers(backend, unique);
    const priced = unique.filter((id) => offers[id]?.length);

    return {
      currency: CURRENCY,
      parts: priced.map((id) => ({ id, offers: offers[id].map(toOffer) })),
      out_of_stock: priced.filter((id) => !bestOffer(offers[id])),
      no_price: unique.filter((id) => !offers[id]?.length),
    };
  },
});

/** The parts of a build, each one once with how many times it was chosen. */
function countParts(list: Build.List) {
  return Object.entries(list).flatMap(([key, value]) => {
    const counts = new Map<string, number>();
    for (const id of [value ?? []].flat()) counts.set(id, (counts.get(id) ?? 0) + 1);
    return [...counts].map(([id, quantity]) => ({ product: key as Products, id, quantity }));
  });
}

const PricedBuildSchema = BuildListSchema.refine(
  (list) => partIds(list).every(isUUID),
  "Use the IDs of the parts, not their slugs or names."
)
  .refine((list) => partIds(list).length > 0, "The build has no part.")
  .refine((list) => partIds(list).length <= MAX_BUILD_PARTS, "The build has too many parts.");

const getBuildPrice = defineTool({
  name: "get_build_price",
  title: "Get build price",
  description:
    "Add up a build list in VND from the cheapest offer in stock of each part, and compare it " +
    "with a budget. Repeated IDs are counted each time. The total leaves out the parts under " +
    "no_price (with last_offer, the last price known, when there is one) and not_found (not in " +
    `the catalog, or in another category): the real total is then higher. ${STOCK_RULE} ` +
    "within_budget is null when it cannot be known. This does not check compatibility: " +
    "use validate_build for that.",
  inputSchema: z.object({
    build_list: PricedBuildSchema,
    budget: z.number().positive().optional().describe("Budget in VND, such as 25000000"),
  }),
  handler: async ({ build_list, budget }, { backend }) => {
    const chosen = countParts(build_list);
    const [offers, details] = await Promise.all([
      fetchOffers(
        backend,
        chosen.map(({ id }) => id)
      ),
      backend.post<Build.Details<Part.Summary>>(apiPath("build"), build_list),
    ]);

    const parts: object[] = [];
    const noPrice: object[] = [];
    const notFound: object[] = [];
    let total = 0;

    for (const { product, id, quantity } of chosen) {
      const found = [details[product as keyof typeof details] ?? []]
        .flat()
        .find((part) => part.id === id);
      if (!found) {
        notFound.push({ product, id, quantity });
        continue;
      }

      const part = { product, id, name: found.name, quantity };
      const best = bestOffer(offers[id]);
      if (best) {
        const subtotal = best.price * quantity;
        total += subtotal;
        parts.push({ ...part, subtotal, offer: toOffer(best) });
      } else {
        const last = latestOffer(offers[id]);
        noPrice.push({ ...part, ...(last && { last_offer: toOffer(last) }) });
      }
    }

    const complete = noPrice.length === 0 && notFound.length === 0;
    return {
      currency: CURRENCY,
      total,
      total_is_complete: complete,
      ...(budget !== undefined && {
        budget,
        budget_left: budget - total,
        // More parts can only make it more expensive.
        within_budget: total > budget ? false : complete ? true : null,
      }),
      parts,
      no_price: noPrice,
      not_found: notFound,
    };
  },
});

export const priceTools = [getPartPrices, getBuildPrice];

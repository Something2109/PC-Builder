import * as API from "@pc-builder/shared/API";
import Part, { generateSlug, Products } from "@pc-builder/shared/part";
import { BrandDetail, BrandSummary, KindCount, SeriesDetail } from "@pc-builder/shared/part/brand";
import { RetailOffer, RetailOffers } from "@pc-builder/shared/retailer/Product";
import { cache } from "react";

import { bestOffer } from "@/features/retail/utils/price";
import { loadFresh } from "@/utils/load";

/** A series with fewer parts has a page, which the search engines are told to leave out. */
export const MIN_INDEXED_PARTS = 5;

const BRANDS = "/api/brand/catalog";

export const brandHref = (slug: string) => `/brand/${slug}`;
export const seriesHref = (brand: string, series: string) => `/brand/${brand}/series/${series}`;

/** The filtered list of one kind of part. */
export function kindHref(
  part: Products,
  { brand, series, inStock }: { brand: number; series?: number; inStock?: boolean }
) {
  const query = new URLSearchParams({ brand: String(brand) });
  if (series !== undefined) query.set("series", String(series));
  if (inStock) {
    query.set("price_min", "1");
    query.set("sort_key", "price");
    query.set("sort_order", "asc");
  }
  return `/part/${part}?${query}`;
}

export const sumKinds = (kinds: KindCount[]) => ({
  total: kinds.reduce((sum, { total }) => sum + total, 0),
  inStock: kinds.reduce((sum, { inStock }) => sum + inStock, 0),
});

export const getBrands = async () => (await loadFresh<BrandSummary[]>(BRANDS)) ?? [];

/** A brand by its address, or null. The page and its title share one request. */
export const getBrand = cache((slug: string) =>
  loadFresh<BrandDetail>(`${BRANDS}/${encodeURIComponent(slug)}`)
);

export const getSeries = cache((slug: string, series: string) =>
  loadFresh<SeriesDetail>(
    `${BRANDS}/${encodeURIComponent(slug)}/series/${encodeURIComponent(series)}`
  )
);

/** The addresses of the brand and of the series of a part. Without an answer there are none. */
export async function getBrandLinks(
  name?: string | null,
  series?: string | null
): Promise<{ brand?: string; series?: string }> {
  if (!name) return {};
  const brand = await getBrand(generateSlug(name)).catch(() => null);
  // Another brand can have the slug: see withSlugs.
  if (brand?.name !== name) return {};

  const found = brand.series.find((row) => row.name === series);
  return {
    brand: brandHref(brand.slug),
    ...(found && { series: seriesHref(brand.slug, found.slug) }),
  };
}

export type PricedPart = { part: Part.Summary; offer: RetailOffer };

/** The cheapest parts in stock of a brand, or null when they cannot be read. */
export async function getCheapest(brand: number, limit: number): Promise<PricedPart[] | null> {
  try {
    const query = `brand=${brand}&price_min=1&sort_key=price&sort_order=asc&limit=${limit}`;
    const parts = await loadFresh<API.Payload<Part.Summary>>(`/api/part?${query}`);
    if (!parts) return null;
    if (parts.list.length === 0) return [];

    const ids = parts.list.map(({ id }) => id).join(",");
    const offers = await loadFresh<RetailOffers>(`/api/retail/offers?parts=${ids}`);
    if (!offers) return null;

    return parts.list.flatMap((part) => {
      const offer = bestOffer(offers[part.id]);
      return offer ? [{ part, offer }] : [];
    });
  } catch {
    // The rest of the page is still useful.
    return null;
  }
}

import { SHOPS } from "@pc-builder/shared/retailer/shops";

import { brandHref, getBrandLinks, getBrands } from "@/features/brand/server";
import { shopHref, siteOf } from "@/features/shop/utils";
import { loadFresh } from "@/utils/load";

export type FoundPage =
  | { kind: "brand" | "shop"; name: string; href: string }
  | { kind: "series"; name: string; href: string; brand: string };

type SeriesRow = { name: string; brand: { name: string } | null };

/** The letters and digits only, so "g skill" is "G.Skill" and "an phat" is "An Phát". */
const keyOf = (text: string) =>
  text
    // First, as the next step turns ™ into letters.
    .replace(/[®™©]/g, "")
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

/** The brands, series and shops which have exactly the searched name. */
export async function findPages(search: string): Promise<FoundPage[]> {
  const key = keyOf(search);
  if (!key) return [];

  try {
    const [brands, series] = await Promise.all([
      getBrands(),
      loadFresh<SeriesRow[]>("/api/series?limit=5000"),
    ]);
    const found = (series ?? []).filter(({ name }) => keyOf(name) === key);
    const seriesPages = await Promise.all(
      found.map(async ({ name, brand }): Promise<FoundPage[]> => {
        const { series: href } = await getBrandLinks(brand?.name, name);
        return brand && href ? [{ kind: "series", name, href, brand: brand.name }] : [];
      })
    );

    return [
      ...brands
        .filter(({ name }) => keyOf(name) === key)
        .map(({ name, slug }) => ({ kind: "brand" as const, name, href: brandHref(slug) })),
      ...seriesPages.flat(),
      ...SHOPS.filter((shop) =>
        // "An Phát" is the usual name of "An Phát PC".
        [shop.id, shop.id.replace(/pc$/, ""), keyOf(siteOf(shop))].includes(key)
      ).map(({ id, name }) => ({ kind: "shop" as const, name, href: shopHref(id) })),
    ];
  } catch {
    // The parts are still found.
    return [];
  }
}

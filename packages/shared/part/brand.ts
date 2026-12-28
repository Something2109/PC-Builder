import { Name as Products } from "./product";
import { generateSlug } from "./slug";

/** How many parts of a kind there are, and how many of them a shop has in stock. */
export type KindCount = { part: Products; total: number; inStock: number };

type Named = { id: number; name: string; slug: string };

/**
 * The brand or the series of a part: enough to show it, filter by it and lead to its page. The
 * address is null when there is no such page, as for a series which belongs to another brand.
 */
export type Reference = { id: number; name: string; slug: string | null };

export type BrandSummary = Named & { kinds: KindCount[] };
export type SeriesSummary = Named & { total: number; inStock: number };

/** A brand, with its series which have parts. */
export type BrandDetail = BrandSummary & { series: SeriesSummary[] };
export type SeriesDetail = Named & { brand: Named; kinds: KindCount[] };

/**
 * Give the brands, or the series of one brand, their addresses. When two names give the same one,
 * the lower id gets it, and the other uses its id.
 */
export function withSlugs<T extends { id: number; name: string }>(rows: T[]): (T & Named)[] {
  const taken = new Set<string>();

  return [...rows]
    .sort((a, b) => a.id - b.id)
    .map((row) => {
      const slug = generateSlug(row.name);
      if (!slug || taken.has(slug)) return { ...row, slug: String(row.id) };
      taken.add(slug);
      return { ...row, slug };
    });
}

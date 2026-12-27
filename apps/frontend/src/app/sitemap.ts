import type { MetadataRoute } from "next";

import { Summary } from "@pc-builder/shared/article";
import Part, { Products } from "@pc-builder/shared/part";

import {
  brandHref,
  getBrand,
  getBrands,
  MIN_INDEXED_PARTS,
  seriesHref,
} from "@/features/brand/server";
import { getShops } from "@/features/shop/server";
import { shopHref } from "@/features/shop/utils";
import { getBackendUrl } from "@/utils/api";
import { getAvailableProducts, getTopicsWithArticles } from "@/utils/catalog";
import { getSiteUrl } from "@/utils/site";

/** The most addresses a sitemap can have. */
const MAX_URLS = 50_000;

async function load<T>(path: string, fallback: T): Promise<T> {
  try {
    const response = await fetch(getBackendUrl(path), { cache: "no-store" });
    return response.ok ? await response.json() : fallback;
  } catch {
    return fallback;
  }
}

async function getPartPaths(product: Products): Promise<string[]> {
  const { list } = await load<{ list: Part.Summary[] }>(`/api/part/${product}?limit=${MAX_URLS}`, {
    list: [],
  });
  return [
    `/part/${product}`,
    ...list.map(({ slug }) => `/part/${product}/${encodeURIComponent(slug)}`),
  ];
}

/** The brands, and their series which are not too small. */
async function getBrandPaths(): Promise<string[]> {
  const brands = await getBrands().catch(() => []);
  const paths = await Promise.all(
    brands.map(async ({ slug }) => {
      const brand = await getBrand(slug).catch(() => null);
      const series = (brand?.series ?? []).filter(({ total }) => total >= MIN_INDEXED_PARTS);
      return [brandHref(slug), ...series.map((row) => seriesHref(slug, row.slug))];
    })
  );
  return paths.flat();
}

async function getShopPaths(): Promise<string[]> {
  const shops = await getShops().catch(() => []);
  return shops.filter(({ total }) => total > 0).map(({ id }) => shopHref(id));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [site, products, topics, articles, brands, shops] = await Promise.all([
    getSiteUrl(),
    getAvailableProducts(),
    getTopicsWithArticles(),
    load<{ list: Summary[] }>(`/api/article?limit=${MAX_URLS}`, { list: [] }),
    getBrandPaths(),
    getShopPaths(),
  ]);
  const parts = await Promise.all(products.map(getPartPaths));

  return [
    "/",
    "/part",
    "/build",
    ...topics.map((topic) => `/${topic}`),
    ...articles.list.map(({ slug, id }) => `/article/${encodeURIComponent(slug || id)}`),
    "/brand",
    ...brands,
    "/shop",
    ...shops,
    ...parts.flat(),
  ]
    .slice(0, MAX_URLS)
    .map((path) => ({ url: `${site}${path}` }));
}

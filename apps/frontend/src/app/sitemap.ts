import type { MetadataRoute } from "next";

import { Summary } from "@pc-builder/shared/article";
import Part, { Products } from "@pc-builder/shared/part";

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

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [site, products, topics, articles] = await Promise.all([
    getSiteUrl(),
    getAvailableProducts(),
    getTopicsWithArticles(),
    load<Summary[]>("/api/article", []),
  ]);
  const parts = await Promise.all(products.map(getPartPaths));

  return [
    "/",
    "/part",
    "/build",
    ...topics.map((topic) => `/${topic}`),
    ...articles.map(({ slug, id }) => `/article/${encodeURIComponent(slug || id)}`),
    ...parts.flat(),
  ]
    .slice(0, MAX_URLS)
    .map((path) => ({ url: `${site}${path}` }));
}

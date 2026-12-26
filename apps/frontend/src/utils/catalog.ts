import { Products } from "@pc-builder/shared/part";

import { getBackendUrl } from "./api";
import { Topics } from "./topics";

/** The products with at least one part, in the usual order. All of them when it cannot be known. */
export async function getAvailableProducts(): Promise<Products[]> {
  const products = Object.values(Products);
  try {
    const response = await fetch(getBackendUrl("/api/part/filter"), { next: { revalidate: 300 } });
    if (!response.ok) return products;

    const { part } = (await response.json()) as { part?: Products[] };
    return part?.length ? products.filter((product) => part.includes(product)) : products;
  } catch {
    return products;
  }
}

/** The topics of the menu which have a published article. */
export async function getTopicsWithArticles(): Promise<string[]> {
  const topics = await Promise.all(
    Topics.map(async (topic) => {
      try {
        const response = await fetch(getBackendUrl(`/api/article?topic=${topic}&limit=1`), {
          next: { revalidate: 60 },
        });
        return response.ok && (await response.json()).length > 0 ? [topic] : [];
      } catch {
        return [];
      }
    })
  );
  return topics.flat();
}

/** Whether there is a sample build to show. */
export async function hasSampleBuilds(): Promise<boolean> {
  try {
    const response = await fetch(getBackendUrl("/api/saved-build/samples"), {
      next: { revalidate: 60 },
    });
    return response.ok && (await response.json()).length > 0;
  } catch {
    return false;
  }
}

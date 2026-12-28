import Part, { Products } from "@pc-builder/shared/part";
import { cache } from "react";

import { getBackendUrl } from "@/utils/api";

export function isProduct(value: string): value is Products {
  return Object.values<string>(Products).includes(value);
}

/** A part by its slug, or null. The page and its title share one request. */
export const getPart = cache(async (part: string, slug: string): Promise<Part.Detail | null> => {
  if (!isProduct(part)) return null;

  const response = await fetch(getBackendUrl(`/api/part/${part}/${encodeURIComponent(slug)}`));
  if (response.ok) return response.json();
  if (response.status >= 500) throw new Error(`Cannot load the part: ${response.status}`);
  return null;
});

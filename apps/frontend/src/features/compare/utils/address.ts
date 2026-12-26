import { Products } from "@pc-builder/shared/part";

export const MIN_COMPARED = 2;
export const MAX_COMPARED = 4;

/** The address of a comparison. It has the slugs, so a link can be read and shared. */
export const compareHref = (part: Products, slugs: string[]) =>
  slugs.length > 0
    ? `/compare/${part}?parts=${slugs.map(encodeURIComponent).join(",")}`
    : `/compare/${part}`;

/** The slugs of an address, each one once. */
export function parseSlugs(query: string | string[] | undefined): string[] {
  const slugs = [query ?? []].flat().flatMap((text) => text.split(","));
  // "." and ".." would ask the backend for another address.
  return [...new Set(slugs.map((slug) => slug.trim()))].filter((slug) => !/^\.*$/.test(slug));
}

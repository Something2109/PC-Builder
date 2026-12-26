import { Shop } from "@pc-builder/shared/retailer/shops";

export const shopHref = (id: string) => `/shop/${id}`;

/** The address of a shop, as people write it. */
export const siteOf = ({ website }: Shop) => new URL(website).hostname.replace(/^www\./, "");

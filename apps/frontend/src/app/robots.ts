import type { MetadataRoute } from "next";

import { getSiteUrl } from "@/utils/site";

export default async function robots(): Promise<MetadataRoute.Robots> {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/auth/",
        "/account",
        "/crawler",
        "/mapper",
        "/aliases",
        "/build/",
        "/search",
        "/compare/",
        "/*/edit$",
        "/*/new$",
      ],
    },
    sitemap: `${await getSiteUrl()}/sitemap.xml`,
  };
}

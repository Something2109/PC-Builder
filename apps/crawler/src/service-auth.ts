import type { NextFunction, Request, Response } from "express";

import { timingSafeEqual } from "node:crypto";

/**
 * Only answer the backend, which sends the token it shares with the crawler
 * (CRAWLER_INGEST_TOKEN). Without a configured token every request is refused.
 */
export function requireServiceToken(token = process.env.CRAWLER_INGEST_TOKEN) {
  const expected = token ? Buffer.from(token) : undefined;

  return (req: Pick<Request, "headers">, res: Response, next: NextFunction) => {
    const header = req.headers["x-crawler-token"];
    const received = Buffer.from(typeof header === "string" ? header : "");

    if (expected && received.length === expected.length && timingSafeEqual(received, expected)) {
      return next();
    }
    res.status(403).json({ error: "Invalid internal service token." });
  };
}

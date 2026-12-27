import { json, NextFunction, Request, Response } from "express";

/** The routes which take more than the default 100 KB. */
const LIMITS: { limit: string; paths: (string | RegExp)[] }[] = [
  {
    // Batches of crawled data and imported parts
    limit: "10mb",
    paths: [
      "/api/crawler/ingest",
      "/api/crawler/parts",
      "/api/crawler/trace",
      "/api/mapper",
      "/api/retail/import",
      /^\/api\/part\/[^/]+\/bulk\/?$/,
    ],
  },
  // A long article, with its blocks
  { limit: "1mb", paths: ["/api/article"] },
];

/** The parsers of these routes, to use before the default one. */
export function largeBodies() {
  return LIMITS.map(({ limit, paths }) => {
    const parse = json({ limit });
    // Wrapped: Nest leaves out its own parser when it finds one named "jsonParser"
    return [
      paths,
      (req: Request, res: Response, next: NextFunction) => parse(req, res, next),
    ] as const;
  });
}

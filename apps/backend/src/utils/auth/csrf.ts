import { Request } from "express";

/** Endpoints the crawler service posts to, which carry the shared crawler token, not a CSRF token. */
const CRAWLER_INTERNAL_PATHS = new Set([
  "/api/crawler/ingest",
  "/api/crawler/parts",
  "/api/crawler/trace",
]);

/**
 * Whether a request is exempt from the CSRF protection: the auth routes, which give the
 * token, and the crawler's service-to-service calls, which InternalServiceGuard protects.
 * Only the path counts: anyone can write anything in the query of a link.
 */
export function skipCsrfProtection(request: Pick<Request, "originalUrl">): boolean {
  const path = request.originalUrl.split("?")[0];
  return path.startsWith("/api/auth/") || CRAWLER_INTERNAL_PATHS.has(path);
}

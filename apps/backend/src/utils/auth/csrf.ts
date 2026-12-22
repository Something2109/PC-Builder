import { Request } from "express";

/** Endpoints the crawler service posts to, which carry the shared crawler token, not a CSRF token. */
const CRAWLER_INTERNAL_PATHS = new Set(["/api/crawler/ingest", "/api/crawler/trace"]);

/**
 * Whether a request is exempt from the CSRF protection: auth, mapper and bulk routes, and
 * the crawler's service-to-service calls, which InternalServiceGuard protects instead.
 */
export function skipCsrfProtection(request: Pick<Request, "originalUrl">): boolean {
  const url = request.originalUrl;
  return (
    url.startsWith("/api/auth") ||
    url.includes("/mapper/") ||
    url.includes("/bulk") ||
    CRAWLER_INTERNAL_PATHS.has(url.split("?")[0])
  );
}

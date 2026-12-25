export const LoginPath = "/auth/login";
const Base = "http://internal.invalid";

/** Where to go after signing in. Only a page of this site: any other address gives the home page. */
export function safeRedirect(target?: string | string[] | null): string {
  if (typeof target !== "string" || !target.startsWith("/")) return "/";

  try {
    // The parser reads "//host", "/\host" and control characters the way the browser does.
    const url = new URL(target, Base);
    if (url.origin !== Base || url.pathname.startsWith("//")) return "/";
    if (url.pathname === LoginPath) return "/";
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return "/";
  }
}

/** The sign in page, which comes back to the given page with its filters. */
export function loginHref(pathname: string, search?: { toString(): string } | null): string {
  const query = search?.toString().replace(/^\?/, "");
  const target = safeRedirect(query ? `${pathname}?${query}` : pathname);
  return target === "/" ? LoginPath : `${LoginPath}?redirect=${encodeURIComponent(target)}`;
}

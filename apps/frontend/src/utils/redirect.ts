export const LoginPath = "/auth/login";
export const SignUpPath = "/auth/signup";

/** Whether the page is one to sign in or sign up: useless once signed in. */
export const isAuthForm = (pathname: string) => pathname === LoginPath || pathname === SignUpPath;

const Base = "http://internal.invalid";

/** Where to go after signing in. Only a page of this site: any other address gives the home page. */
export function safeRedirect(target?: string | string[] | null): string {
  if (typeof target !== "string" || !target.startsWith("/")) return "/";

  try {
    // The parser reads "//host", "/\host" and control characters the way the browser does.
    const url = new URL(target, Base);
    if (url.origin !== Base || url.pathname.startsWith("//")) return "/";
    if (isAuthForm(url.pathname)) return "/";
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return "/";
  }
}

/** The page to create an account, which comes back to the given page. */
export const signUpHref = (pathname: string) => loginHref(pathname, null, SignUpPath);

/** The sign in page, which comes back to the given page with its filters. */
export function loginHref(
  pathname: string,
  search?: { toString(): string } | null,
  form = LoginPath
): string {
  const query = search?.toString().replace(/^\?/, "");
  const target = safeRedirect(query ? `${pathname}?${query}` : pathname);
  return target === "/" ? form : `${form}?redirect=${encodeURIComponent(target)}`;
}

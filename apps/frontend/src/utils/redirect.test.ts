import { describe, expect, it } from "vitest";

import { loginHref, safeRedirect, signUpHref } from "./redirect";

describe("safeRedirect", () => {
  it.each([
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "/\t/evil.example",
    "/.//evil.example",
    "javascript:alert(1)",
    "evil.example",
    "",
    "/auth/login?redirect=/part",
    "/auth/signup?redirect=/part",
    undefined,
    null,
  ])("gives the home page for %j", (target) => expect(safeRedirect(target)).toBe("/"));

  it("refuses a repeated parameter", () => expect(safeRedirect(["/a", "/b"])).toBe("/"));

  it("keeps a page of this site with its filters", () =>
    expect(safeRedirect("/part/cpu?socket=AM4&page=2#list")).toBe(
      "/part/cpu?socket=AM4&page=2#list"
    ));
});

describe("signUpHref", () => {
  it("comes back to the page too", () => {
    expect(signUpHref("/build?a=1")).toBe("/auth/signup?redirect=%2Fbuild%3Fa%3D1");
    expect(signUpHref("/")).toBe("/auth/signup");
  });
});

describe("loginHref", () => {
  it("carries the filters through the sign in page", () => {
    const href = loginHref("/part/cpu", new URLSearchParams("socket=AM4&page=2"));
    const target = new URL(href, "http://localhost").searchParams.get("redirect");
    expect(target).toBe("/part/cpu?socket=AM4&page=2");
  });

  it("has nothing to carry from the home page", () => expect(loginHref("/")).toBe("/auth/login"));
});

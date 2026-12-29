import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { headersMock } = vi.hoisted(() => ({
  headersMock: vi.fn<() => Promise<Headers>>(),
}));

vi.mock("next/headers", () => ({ headers: headersMock }));

import { getSiteUrl } from "./site";

describe("getSiteUrl", () => {
  beforeEach(() => {
    vi.stubEnv("SITE_URL", "");
    headersMock.mockReset();
  });

  afterEach(() => vi.unstubAllEnvs());

  it("returns SITE_URL without trailing slashes and skips headers", async () => {
    vi.stubEnv("SITE_URL", "https://pcbuilder.example///");

    await expect(getSiteUrl()).resolves.toBe("https://pcbuilder.example");
    expect(headersMock).not.toHaveBeenCalled();
  });

  it("prefers x-forwarded-host and x-forwarded-proto over host", async () => {
    headersMock.mockResolvedValue(
      new Headers({
        "x-forwarded-host": "proxy.example",
        "x-forwarded-proto": "https",
        host: "internal:3000",
      })
    );

    await expect(getSiteUrl()).resolves.toBe("https://proxy.example");
  });

  it("falls back to host and http", async () => {
    headersMock.mockResolvedValue(new Headers({ host: "example.com:8080" }));

    await expect(getSiteUrl()).resolves.toBe("http://example.com:8080");
  });

  it("falls back to localhost:3000 when no host header is present", async () => {
    headersMock.mockResolvedValue(new Headers());

    await expect(getSiteUrl()).resolves.toBe("http://localhost:3000");
  });
});

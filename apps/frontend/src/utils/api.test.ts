import { afterEach, describe, expect, it, vi } from "vitest";

import { getBackendUrl } from "./api";

describe("getBackendUrl", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("joins a path onto BACKEND_HOST", () => {
    vi.stubEnv("BACKEND_HOST", "http://backend:4000");

    expect(getBackendUrl("/api/part?page=2").toString()).toBe(
      "http://backend:4000/api/part?page=2"
    );
  });

  it("replaces any base path when the path starts with a slash", () => {
    vi.stubEnv("BACKEND_HOST", "http://backend:4000/ignored");

    expect(getBackendUrl("/api/article").toString()).toBe("http://backend:4000/api/article");
  });

  it("throws when BACKEND_HOST is missing", () => {
    vi.stubEnv("BACKEND_HOST", "");

    expect(() => getBackendUrl("/api/part")).toThrow(TypeError);
  });
});

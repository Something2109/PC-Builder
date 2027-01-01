import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { loadFresh } from "./load";

describe("loadFresh", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubEnv("BACKEND_HOST", "http://backend:4000");
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("fetches without caching and returns the parsed body on success", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 }));

    await expect(loadFresh<{ ok: boolean }>("/api/saved-build/abc")).resolves.toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledWith(new URL("http://backend:4000/api/saved-build/abc"), {
      cache: "no-store",
    });
  });

  it("returns null for non-5xx error responses", async () => {
    fetchMock.mockResolvedValue(new Response("Not found", { status: 404 }));

    await expect(loadFresh("/api/saved-build/missing")).resolves.toBeNull();
  });

  it("throws with the path and status for 5xx responses", async () => {
    fetchMock.mockResolvedValue(new Response("Error", { status: 503 }));

    await expect(loadFresh("/api/saved-build/abc")).rejects.toThrow(
      "Cannot load /api/saved-build/abc: 503"
    );
  });
});

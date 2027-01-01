import { Products } from "@pc-builder/shared/part";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getAvailableProducts, getTopicsWithArticles, hasSampleBuilds } from "./catalog";

describe("catalog", () => {
  const allProducts = Object.values(Products);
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

  describe("getAvailableProducts", () => {
    it("filters available products in the usual Products order", async () => {
      fetchMock.mockResolvedValue(
        new Response(JSON.stringify({ part: [Products.RAM, Products.CPU] }), { status: 200 })
      );

      await expect(getAvailableProducts()).resolves.toEqual([Products.CPU, Products.RAM]);
      expect(fetchMock).toHaveBeenCalledWith(new URL("http://backend:4000/api/part/filter"), {
        next: { revalidate: 300 },
      });
    });

    it("returns all products when the response list is empty or missing", async () => {
      fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ part: [] }), { status: 200 }));
      await expect(getAvailableProducts()).resolves.toEqual(allProducts);

      fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 200 }));
      await expect(getAvailableProducts()).resolves.toEqual(allProducts);
    });

    it("returns all products on non-ok response or network error", async () => {
      fetchMock.mockResolvedValueOnce(new Response("err", { status: 500 }));
      await expect(getAvailableProducts()).resolves.toEqual(allProducts);

      fetchMock.mockRejectedValueOnce(new Error("Offline"));
      await expect(getAvailableProducts()).resolves.toEqual(allProducts);
    });
  });

  describe("getTopicsWithArticles", () => {
    it("keeps only topics whose request succeeds with total > 0", async () => {
      fetchMock.mockImplementation(async (input) => {
        const url = input.toString();
        if (url.includes("topic=guide")) {
          return new Response(JSON.stringify({ total: 2 }), { status: 200 });
        }
        return new Response(JSON.stringify({ total: 0 }), { status: 200 });
      });

      await expect(getTopicsWithArticles()).resolves.toEqual(["guide"]);
    });

    it("drops topics that fail or throw without failing the whole call", async () => {
      fetchMock.mockImplementation(async (input) => {
        const url = input.toString();
        if (url.includes("topic=introduction")) {
          throw new Error("boom");
        }
        return new Response("err", { status: 500 });
      });

      await expect(getTopicsWithArticles()).resolves.toEqual([]);
    });
  });

  describe("hasSampleBuilds", () => {
    it("returns true only when the response is ok and has at least one build", async () => {
      fetchMock.mockResolvedValueOnce(
        new Response(JSON.stringify([{ shareId: "s1" }]), { status: 200 })
      );
      await expect(hasSampleBuilds()).resolves.toBe(true);

      fetchMock.mockResolvedValueOnce(new Response(JSON.stringify([]), { status: 200 }));
      await expect(hasSampleBuilds()).resolves.toBe(false);

      fetchMock.mockResolvedValueOnce(new Response("err", { status: 500 }));
      await expect(hasSampleBuilds()).resolves.toBe(false);

      fetchMock.mockRejectedValueOnce(new Error("Offline"));
      await expect(hasSampleBuilds()).resolves.toBe(false);
    });
  });
});

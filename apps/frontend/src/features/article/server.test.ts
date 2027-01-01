import { beforeEach, describe, expect, it, vi } from "vitest";

import { getArticleLists, getPartArticles, searchArticles } from "./server";

const user = vi.hoisted(() => ({ role: "" }));
vi.mock("@/features/auth/server", () => ({
  verifyToken: async () => (user.role ? user : null),
  authHeaders: async () => ({}),
}));
vi.mock("next/navigation", () => ({
  redirect: (href: string) => {
    throw new Error(`redirect ${href}`);
  },
}));

const requests: URLSearchParams[] = [];
beforeEach(() => {
  user.role = "";
  requests.length = 0;
  vi.stubEnv("BACKEND_HOST", "http://backend");
  vi.stubGlobal("fetch", async (url: URL) => {
    requests.push(url.searchParams);
    return Response.json({ total: 120, list: [] });
  });
});

it("asks for the page of the address", async () => {
  const lists = await getArticleLists("/guide", { page: "3" }, { topic: "guide" });

  expect(Object.fromEntries(requests[0])).toMatchObject({ topic: "guide", page: "3", limit: "50" });
  expect(lists?.paging).toEqual({
    ...{ pathname: "/guide", query: "", page: 3, pageSize: 50, total: 120 },
  });
});

it("keeps the searched words in the pages", async () => {
  const lists = await getArticleLists("/article", { q: "a&b" }, { q: "a&b" });
  expect(requests[0].get("q")).toBe("a&b");
  expect(lists?.paging.query).toBe("q=a%26b");

  await expect(getArticleLists("/article", { page: "9" }, { q: "a&b" })).rejects.toThrow(
    "redirect /article?q=a%26b&page=3"
  );
});

describe("searchArticles", () => {
  it("asks for the first published articles", async () => {
    expect(await searchArticles(" build a pc ")).toEqual({ total: 120, list: [] });
    expect(Object.fromEntries(requests[0])).toEqual({
      ...{ q: "build a pc", status: "published", page: "1", limit: "4" },
    });
  });

  it("asks nothing for a blank search", async () => {
    expect(await searchArticles("  ")).toEqual({ total: 0, list: [] });
    expect(requests).toHaveLength(0);
  });
});

it("asks for the published articles of a kind of part", async () => {
  await getPartArticles("cpu");
  expect(Object.fromEntries(requests[0])).toEqual({
    ...{ part: "cpu", status: "published", page: "1", limit: "4" },
  });
});

it.each([
  ["refuses", async () => new Response("", { status: 500 })],
  ["is down", () => Promise.reject(new Error("down"))],
])("finds no article when the backend %s", async (_, answer) => {
  vi.stubGlobal("fetch", answer);

  expect(await searchArticles("cpu")).toEqual({ total: 0, list: [] });
  expect(await getPartArticles("cpu")).toEqual([]);
});

it("goes to the last page when there is no such page", async () => {
  await expect(getArticleLists("/guide", { page: "9" })).rejects.toThrow("redirect /guide?page=3");
});

it("gives every draft to an editor, on the first page only", async () => {
  user.role = "admin";
  await getArticleLists("/article", {});
  const drafts = requests.find((query) => query.get("status") === "draft");
  expect(Number(drafts?.get("limit"))).toBeGreaterThanOrEqual(1000);

  requests.length = 0;
  await getArticleLists("/article", { page: "2" });
  expect(requests).toHaveLength(1);
});

it("repeats topic and tag filters for published articles, drafts, and paging", async () => {
  user.role = "admin";
  const lists = await getArticleLists(
    "/article",
    { topic: ["guide", "introduction"], tag: ["a%b", 'c "d"'] },
    { topic: ["guide", "introduction"], tag: ["a%b", 'c "d"'] }
  );

  for (const query of requests) {
    expect(query.getAll("topic")).toEqual(["guide", "introduction"]);
    expect(query.getAll("tag")).toEqual(["a%b", 'c "d"']);
  }
  expect(lists?.paging.query).toBe("topic=guide&topic=introduction&tag=a%25b&tag=c+%22d%22");

  await expect(
    getArticleLists(
      "/article",
      { page: "9", topic: ["guide"], tag: ["a%b"] },
      { topic: ["guide"], tag: ["a%b"] }
    )
  ).rejects.toThrow("redirect /article?topic=guide&tag=a%25b&page=3");
});

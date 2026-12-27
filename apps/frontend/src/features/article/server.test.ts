import { beforeEach, expect, it, vi } from "vitest";

import { getArticleLists } from "./server";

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
  expect(lists?.paging).toEqual({ pathname: "/guide", page: 3, pageSize: 50, total: 120 });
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

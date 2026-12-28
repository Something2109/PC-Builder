import { expect, it, vi } from "vitest";

import { getArticleLists } from "@/features/article/server";

import PartTopicPage from "./[part]/page";
import TopicPage from "./page";

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("not found");
  },
}));
vi.mock("@/features/article/server", () => ({ getArticleLists: vi.fn() }));
vi.mock("@/features/article/components/ArticleIndex", () => ({ ArticleIndex: () => null }));

const searchParams = Promise.resolve({});

it("asks for no articles at an address which is no topic, as the icon of the browser", async () => {
  const params = Promise.resolve({ topic: "favicon.ico" });
  await expect(TopicPage({ params, searchParams })).rejects.toThrow("not found");

  const withPart = Promise.resolve({ topic: "favicon.ico", part: "cpu" as never });
  await expect(PartTopicPage({ params: withPart, searchParams })).rejects.toThrow("not found");

  expect(getArticleLists).not.toHaveBeenCalled();
});

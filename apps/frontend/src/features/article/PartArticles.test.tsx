import { Products } from "@pc-builder/shared/part";
import { render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import { PartArticles } from "./PartArticles";

const request = vi.hoisted(() => ({ language: "" }));
vi.mock("next/headers", () => ({
  cookies: async () => new Map(),
  headers: async () => new Headers({ "accept-language": request.language }),
}));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/features/auth", () => ({ Guard: () => null }));
vi.mock("@/features/auth/server", () => ({}));

const article = {
  ...{ id: "a1", slug: "a-guide", title: "A guide", standfirst: "", author: "Me", topic: [] },
  ...{ part: ["psu"], status: "published", views: 0, createdAt: "2026-12-26T10:00:00.000Z" },
};
let list: unknown[];

beforeEach(() => {
  process.env.BACKEND_HOST = "http://backend";
  list = [article];
  vi.stubGlobal("fetch", async () => Response.json({ total: list.length, list }));
});

it.each([
  ["en-US", "Articles about PSU"],
  ["vi-VN", "Bài viết về nguồn"],
])("shows the articles about a kind of part in %s", async (language, title) => {
  request.language = language;
  render(await PartArticles({ part: Products.PSU }));

  expect(screen.getByRole("region", { name: title })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /A guide/ })).toHaveAttribute("href", "/article/a-guide");
});

it("draws nothing without articles", async () => {
  list = [];
  const { container } = render(await PartArticles({ part: Products.PSU }));
  expect(container).toBeEmptyDOMElement();
});

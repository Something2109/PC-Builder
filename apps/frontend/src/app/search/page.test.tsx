import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import SearchPage from "./page";

vi.mock("next/headers", () => ({
  cookies: async () => new Map(),
  headers: async () => new Headers({ "accept-language": "en-US" }),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
  redirect: (href: string) => {
    throw new Error(`REDIRECT ${href}`);
  },
}));
vi.mock("@/features/auth", () => ({ Guard: () => null }));
vi.mock("@/features/auth/server", () => ({}));
vi.mock("@/features/search/server", () => ({ findPages: async () => [] }));
vi.mock("@/layout/SearchBar", () => ({ SearchBar: () => null }));
// The async components cannot be drawn here.
vi.mock("@/features/part/components/catalog/PartPanel", () => ({
  default: ({ item }: { item: { name: string } }) => <p>{item.name}</p>,
}));
vi.mock("@/features/part/components/catalog/NoResults", () => ({
  NoResults: () => <p>nothing found</p>,
}));

const article = (id: number) => ({
  ...{ id: `a${id}`, slug: `article-${id}`, title: `Article ${id}`, standfirst: "", author: "Me" },
  ...{ topic: [], part: [], status: "published", views: 0, createdAt: "2026-12-26T10:00:00.000Z" },
});

let parts: number;
let articles: number;
let articlesDown: boolean;
let asked: URL[];

beforeEach(() => {
  process.env.BACKEND_HOST = "http://backend";
  parts = 1;
  articles = 2;
  articlesDown = false;
  asked = [];
  vi.stubGlobal("fetch", async (url: URL) => {
    asked.push(url);
    if (url.pathname === "/api/part") {
      const part = { id: "p1", part: "cpu", name: "Ryzen 5", slug: "ryzen-5" };
      return Response.json({ total: parts, list: parts ? [part] : [] });
    }
    if (articlesDown) throw new Error("down");
    const list = Array.from({ length: Math.min(articles, 4) }, (_, id) => article(id));
    return Response.json({ total: articles, list });
  });
});

const show = async (query: Record<string, string>) =>
  render(await SearchPage({ searchParams: Promise.resolve(query) }));

const part = () => screen.queryByText("Ryzen 5");
const section = () => screen.queryByRole("region", { name: "Articles" });
const seeAll = () => screen.queryByRole("link", { name: /See all/ });

describe("SearchPage", () => {
  it("shows the articles beside the parts", async () => {
    await show({ q: "ryzen" });

    expect(part()).toBeInTheDocument();
    expect(section()).toContainElement(screen.getByRole("heading", { name: "Article 1" }));
    expect(screen.getByRole("link", { name: "2 articles" })).toHaveAttribute("href", "#articles");
    expect(seeAll()).not.toBeInTheDocument();
  });

  it("leads to all of the articles when there are more", async () => {
    articles = 9;
    await show({ q: "a & b" });
    expect(seeAll()).toHaveAttribute("href", "/article?q=a+%26+b");
  });

  it("does not say that nothing is found when only articles match", async () => {
    parts = 0;
    await show({ q: "guide" });

    expect(section()).toBeInTheDocument();
    expect(screen.queryByText("nothing found")).not.toBeInTheDocument();
    expect(screen.queryByText(/0 results/)).not.toBeInTheDocument();
  });

  it("says that nothing is found when neither matches", async () => {
    parts = 0;
    articles = 0;
    await show({ q: "xyz" });

    expect(screen.getByText("nothing found")).toBeInTheDocument();
    expect(section()).not.toBeInTheDocument();
  });

  it("still shows the parts when the articles cannot be read", async () => {
    articlesDown = true;
    await show({ q: "ryzen" });

    expect(part()).toBeInTheDocument();
    expect(section()).not.toBeInTheDocument();
  });

  it("does not look for the articles of a blank search, nor on the next pages", async () => {
    parts = 60;
    await show({ q: " " });
    await show({ q: "ryzen", page: "2" });
    expect(asked.map((url) => url.pathname)).toEqual(["/api/part", "/api/part"]);
  });
});

import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ArticleIndex } from "@/features/article/components/ArticleIndex";
import { getArticleLists } from "@/features/article/server";

import ArticleIndexPage, { generateMetadata } from "./page";

vi.mock("next/headers", () => ({
  cookies: async () => new Map(),
  headers: async () => new Headers({ "accept-language": "en-US" }),
}));
vi.mock("@/features/article/server", () => ({ getArticleLists: vi.fn() }));
// An async component cannot be drawn here.
vi.mock("@/features/article/components/ArticleIndex", () => ({
  ArticleIndex: vi.fn(({ title, description, empty }) => (
    <>
      <h1>{title}</h1>
      <p>{description}</p>
      <p>{empty.title}</p>
      {empty.actionHref && <a href={empty.actionHref}>{empty.actionLabel}</a>}
    </>
  )),
}));

const paging = { pathname: "/article", query: "q=cpu", page: 1, pageSize: 50, total: 3 };

beforeEach(() => {
  vi.mocked(getArticleLists).mockReset();
  vi.mocked(getArticleLists).mockResolvedValue({
    ...{ articles: [], drafts: [], isEditor: false, paging },
  });
});

const propsOf = (query: Record<string, string | string[]>) => ({
  searchParams: Promise.resolve(query),
});

describe("ArticleIndexPage", () => {
  it("says what is searched, and leads back to all of the articles", async () => {
    render(await ArticleIndexPage(propsOf({ q: " cpu " })));

    expect(getArticleLists).toHaveBeenCalledWith("/article", { q: " cpu " }, { q: "cpu" });
    expect(screen.getByRole("heading")).toHaveTextContent("Articles for “cpu”");
    expect(screen.getByText(/3 articles/)).toBeInTheDocument();
    expect(screen.getByText("No article matches “cpu”")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "All articles" })).toHaveAttribute("href", "/article");
    expect(vi.mocked(ArticleIndex).mock.lastCall?.[0].paging).toEqual(paging);
  });

  it("lists everything for a blank search", async () => {
    render(await ArticleIndexPage(propsOf({ q: " " })));

    expect(getArticleLists).toHaveBeenCalledWith("/article", { q: " " }, {});
    expect(screen.getByRole("heading")).toHaveTextContent("Introductions & Guides");
  });

  it("keeps the searches out of the search engines", async () => {
    expect(await generateMetadata(propsOf({ q: "cpu" }))).toMatchObject({
      ...{ title: "Articles for “cpu”", robots: { index: false } },
    });
    expect(await generateMetadata(propsOf({ tag: "airflow" }))).toMatchObject({
      robots: { index: false },
    });
    expect(await generateMetadata(propsOf({}))).not.toHaveProperty("robots");
  });

  it("filters by normalized repeated topic and tag values and offers clearing when empty", async () => {
    render(
      await ArticleIndexPage(propsOf({ topic: ["guide", "guide"], tag: ["  RAM  ", "a%b", ""] }))
    );

    expect(getArticleLists).toHaveBeenCalledWith(
      "/article",
      { topic: ["guide", "guide"], tag: ["  RAM  ", "a%b", ""] },
      { topic: ["guide"], tag: ["ram", "a%b"] }
    );
    expect(screen.getByText("No articles match these filters")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Clear filters" })).toHaveAttribute("href", "/article");
    expect(screen.getByRole("link", { name: "All articles" })).toHaveAttribute("href", "/article");
  });
});

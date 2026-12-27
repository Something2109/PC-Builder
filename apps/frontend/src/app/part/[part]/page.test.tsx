import { Products } from "@pc-builder/shared/part";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { getPart } from "@/features/part/server";

import PartPage from "./[slug]/page";
import PartListPage from "./page";

vi.mock("next/headers", () => ({
  cookies: async () => new Map(),
  headers: async () => new Headers({ "accept-language": "en-US" }),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  notFound: vi.fn(),
  redirect: vi.fn(),
}));
vi.mock("@/features/auth", () => ({ Guard: () => null }));
vi.mock("@/features/brand/server", () => ({ getBrandLinks: async () => ({}) }));
vi.mock("@/features/part/server", () => ({ getPart: vi.fn() }));
// What is around the articles has tests of its own.
vi.mock("@/features/compare/components/CompareBar", () => ({ default: () => null }));
vi.mock("@/features/compare/components/CompareButton", () => ({ default: () => null }));
vi.mock("@/features/compare/components/CompareTable", () => ({ default: () => null }));
vi.mock("@/features/part/components/filter/FilterBar", () => ({ FilterBar: () => null }));
vi.mock("@/features/part/components/filter/SortSelect", () => ({ LinkSortSelect: () => null }));
vi.mock("@/features/part/components/detail/InfoTable", () => ({ InfoTable: () => null }));
vi.mock("@/features/part/components/detail/Part", () => ({ PartTable: () => null }));
vi.mock("@/features/retail/components/PartOffers", () => ({ default: () => null }));
// An async component cannot be drawn here.
vi.mock("@/features/article/PartArticles", () => ({
  PartArticles: ({ part }: { part: string }) => <p>articles about {part}</p>,
}));

beforeEach(() => {
  process.env.BACKEND_HOST = "http://backend";
  vi.stubGlobal("fetch", async () => Response.json({ total: 120, list: [] }));
});

const articles = () => screen.queryByText("articles about cpu");

describe("PartListPage", () => {
  const show = async (query: Record<string, string>) =>
    render(
      await PartListPage({
        params: Promise.resolve({ part: Products.CPU }),
        searchParams: Promise.resolve(query),
      })
    );

  it("leads to the articles", async () => {
    await show({});
    expect(articles()).toBeInTheDocument();
  });

  it.each<Record<string, string>>([{ page: "2" }, { brand: "1" }])(
    "leaves them out for %j",
    async (query) => {
      await show(query);
      expect(articles()).not.toBeInTheDocument();
    }
  );
});

it("leads to the articles from the page of a part", async () => {
  vi.mocked(getPart).mockResolvedValue({ id: "p1", name: "Ryzen 5" } as never);
  render(await PartPage({ params: Promise.resolve({ part: Products.CPU, slug: "ryzen-5" }) }));
  expect(articles()).toBeInTheDocument();
});

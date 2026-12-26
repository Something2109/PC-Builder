import { Products } from "@pc-builder/shared/part";
import { BrandDetail } from "@pc-builder/shared/part/brand";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import SeriesList from "@/features/brand/components/SeriesList";

import BrandPage, { generateMetadata } from "./page";

vi.mock("next/headers", () => ({
  cookies: async () => new Map(),
  headers: async () => new Headers({ "accept-language": "en-US" }),
}));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
}));
// An async component cannot be drawn here: it has a test of its own below.
vi.mock("@/features/brand/components/SeriesList", async (original) => {
  const { default: List } = await original<{ default: typeof SeriesList }>();
  return { default: vi.fn(() => <p>the series</p>), List };
});

const part = { id: "p1", part: "mainboard", name: "B650M", slug: "b650m" };
const offer = {
  ...{ name: "Main B650M", price: 3000000, link: "https://shop.example/a", retailer: "hacom" },
  ...{ availability: true, updatedAt: "2026-12-26T10:00:00.000Z" },
};

let answers: Record<string, unknown>;

beforeEach(() => {
  process.env.BACKEND_HOST = "http://backend";
  answers = {
    "/api/part": { total: 1, list: [part] },
    "/api/retail/offers": { p1: [offer] },
  };
  vi.stubGlobal("fetch", async (url: URL) => {
    const answer = answers[url.pathname];
    if (answer === 500) return new Response("", { status: 500 });
    return answer ? Response.json(answer) : new Response("", { status: 404 });
  });
});

/** Another name for each test, as the answers are kept. */
function give(slug: string, brand: Partial<BrandDetail>) {
  answers[`/api/brand/catalog/${slug}`] = {
    ...{ id: 1, name: "Gigabyte", slug, series: [] },
    kinds: [
      { part: Products.MAIN, total: 2814, inStock: 1 },
      { part: Products.CASE, total: 92, inStock: 0 },
    ],
    ...brand,
  };
  return { params: Promise.resolve({ slug }) };
}

describe("BrandPage", () => {
  it("shows the kinds, and the cheapest parts in stock", async () => {
    render(await BrandPage(give("gigabyte", {})));

    expect(screen.getByText("2,906 parts · 2 kinds · 1 in stock")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Mainboard 2,814" })).toHaveAttribute(
      "href",
      "/part/mainboard?brand=1"
    );
    expect(screen.getByRole("link", { name: "1 in stock" })).toHaveAttribute(
      "href",
      "/part/mainboard?brand=1&price_min=1&sort_key=price&sort_order=asc"
    );
    expect(screen.getByRole("link", { name: "B650M" })).toHaveAttribute(
      "href",
      "/part/mainboard/b650m"
    );
    expect(screen.getByRole("link", { name: "3.000.000 ₫" })).toHaveAttribute("href", offer.link);
    expect(screen.queryByRole("heading", { name: "Series" })).not.toBeInTheDocument();
  });

  it("shows the series of a brand which has some", async () => {
    const series = [{ id: 5, name: "Ryzen", slug: "ryzen", total: 3, inStock: 0 }];
    render(await BrandPage(give("amd", { series })));
    expect(screen.getByRole("heading", { name: "Series" })).toBeInTheDocument();
  });

  it("says when nothing is in stock, and when the prices cannot be read", async () => {
    const kinds = [{ part: Products.SSD, total: 4, inStock: 0 }];
    render(await BrandPage(give("lexar", { kinds })));
    expect(screen.getByText(/No shop we follow has a price/)).toBeInTheDocument();

    answers["/api/retail/offers"] = 500;
    render(await BrandPage(give("msi", {})));
    expect(screen.getByText("Could not load the prices.")).toBeInTheDocument();
  });

  it("keeps an empty brand out of the search engines, and does not find an unknown one", async () => {
    const empty = give("empty", { kinds: [], name: "Empty" });
    render(await BrandPage(empty));
    expect(screen.getByText("We have no parts of Empty yet.")).toBeInTheDocument();
    expect(await generateMetadata(empty)).toMatchObject({ robots: { index: false } });
    expect(await generateMetadata(give("full", {}))).not.toHaveProperty("robots");

    await expect(BrandPage({ params: Promise.resolve({ slug: "none" }) })).rejects.toThrow(
      "NOT_FOUND"
    );
  });
});

describe("SeriesList", () => {
  it("puts the series after the first twelve behind a button", async () => {
    const { List } = (await import("@/features/brand/components/SeriesList")) as unknown as {
      List: typeof SeriesList;
    };
    const series = Array.from({ length: 15 }, (_, id) => ({
      ...{ id, name: `Series ${id}`, slug: `series-${id}`, total: 1, inStock: 0 },
    }));
    render(await List({ brand: "amd", series }));

    expect(screen.getByText("Show 3 more")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Series 0/ })).toHaveAttribute(
      "href",
      "/brand/amd/series/series-0"
    );
  });
});

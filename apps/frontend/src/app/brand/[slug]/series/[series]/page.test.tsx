import { Products } from "@pc-builder/shared/part";
import { SeriesDetail } from "@pc-builder/shared/part/brand";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import SeriesPage, { generateMetadata } from "./page";

vi.mock("@/lib/axios", () => ({ default: { get: vi.fn().mockResolvedValue({ data: {} }) } }));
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

const ram = { part: Products.RAM, total: 30, inStock: 2 };
const ssd = { part: Products.SSD, total: 1, inStock: 0 };

let asked: URL[];
let kinds: SeriesDetail["kinds"];

beforeEach(() => {
  process.env.BACKEND_HOST = "http://backend";
  asked = [];
  kinds = [ram];
  vi.stubGlobal("fetch", async (url: URL) => {
    asked.push(url);
    if (url.pathname.startsWith("/api/part/")) {
      const total = url.pathname.endsWith("ssd") && url.searchParams.has("price_min") ? 0 : 1;
      const list = [{ id: "a", name: "Trident Z", slug: "trident-z", part: "ram" }];
      return Response.json({ total, list: list.slice(0, total) });
    }
    if (url.pathname.endsWith("/none")) return new Response("", { status: 404 });
    return Response.json({
      ...{ id: 7, name: "Trident Z", slug: "trident-z", kinds },
      brand: { id: 2, name: "G.Skill", slug: "g-skill" },
    });
  });
});

const propsOf = (series: string, query: Record<string, string> = {}) => ({
  params: Promise.resolve({ slug: "g-skill", series }),
  searchParams: Promise.resolve(query),
});

async function show(query?: Record<string, string>) {
  const page = await SeriesPage(propsOf("trident-z", query));
  render(<QueryClientProvider client={new QueryClient()}>{page}</QueryClientProvider>);
}

const listQuery = () => asked.find(({ pathname }) => pathname.startsWith("/api/part/"))!;

describe("SeriesPage", () => {
  it("lists the parts of the series, without tabs for a single kind", async () => {
    await show();

    expect(screen.getByText("G.Skill · 30 parts · 2 in stock")).toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "Kinds of parts" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Filter these parts/ })).toHaveAttribute(
      "href",
      "/part/ram?brand=2&series=7"
    );
    expect(Object.fromEntries(listQuery().searchParams)).toMatchObject({ brand: "2", series: "7" });
    expect(listQuery().searchParams.has("price_min")).toBe(false);
  });

  it("shows only the parts in stock, the cheapest first", async () => {
    await show({ stock: "1" });

    expect(screen.getByRole("link", { name: "In stock 2" })).toHaveAttribute("aria-current");
    expect(Object.fromEntries(listQuery().searchParams)).toMatchObject({
      ...{ price_min: "1", sort_key: "price", sort_order: "asc" },
    });
  });

  it("has a tab for each kind, and ignores an unknown one", async () => {
    kinds = [ram, ssd];
    await show({ part: "ssd", stock: "1" });

    const tabs = within(screen.getByRole("navigation", { name: "Kinds of parts" }));
    expect(tabs.getByRole("link", { name: "SSD 1" })).toHaveAttribute("aria-current");
    expect(tabs.getByRole("link", { name: "RAM 30" })).toHaveAttribute(
      "href",
      "/brand/g-skill/series/trident-z?stock=1"
    );
    expect(screen.getByText("None of these parts is in stock now.")).toBeInTheDocument();

    asked = [];
    await show({ part: "nothing" });
    expect(listQuery().pathname).toBe("/api/part/ram");
  });

  it("goes back to the last page", async () => {
    await expect(SeriesPage(propsOf("trident-z", { page: "9" }))).rejects.toThrow(
      "REDIRECT /brand/g-skill/series/trident-z"
    );
  });

  it("keeps a small series out of the search engines, and does not find an unknown one", async () => {
    expect(await generateMetadata(propsOf("trident-z"))).not.toHaveProperty("robots");
    kinds = [ssd];
    expect(await generateMetadata(propsOf("small"))).toMatchObject({ robots: { index: false } });
    await expect(SeriesPage(propsOf("none"))).rejects.toThrow("NOT_FOUND");
  });
});

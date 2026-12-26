import { Products } from "@pc-builder/shared/part";
import { ShopPart, ShopSummary } from "@pc-builder/shared/retailer/shops";
import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import ShopsPage from "../page";
import ShopPage, { generateMetadata } from "./page";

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

const updatedAt = "2026-12-26T10:00:00.000Z";
const summaries: ShopSummary[] = [
  {
    ...{ id: "hacom", updatedAt },
    kinds: [
      { part: Products.MAIN, total: 60 },
      { part: Products.CPU, total: 2 },
    ],
  },
  { id: "gearvn", updatedAt: null, kinds: [] },
];

const part = (id: string, shops: number, cheapest: boolean): ShopPart => ({
  part: { id, name: `Part ${id}`, slug: `part-${id}`, part: Products.CPU },
  ...{ name: `CPU ${id}`, price: 3000000, link: `https://hacom.vn/${id}` },
  ...{ updatedAt, shops, cheapest },
});

let asked: URL[];

beforeEach(() => {
  process.env.BACKEND_HOST = "http://backend";
  asked = [];
  vi.stubGlobal("fetch", async (url: URL) => {
    asked.push(url);
    if (url.pathname === "/api/retail/shops") return Response.json(summaries);

    const total = url.pathname.endsWith("gearvn") ? 0 : url.searchParams.has("part") ? 2 : 62;
    const data = total ? [part("a", 1, true), part("b", 3, true), part("c", 2, false)] : [];
    return Response.json({ data, total, page: 1, limit: 50, totalPages: 1 });
  });
});

const propsOf = (shop: string, query: Record<string, string> = {}) => ({
  params: Promise.resolve({ shop }),
  searchParams: Promise.resolve(query),
});

describe("ShopPage", () => {
  it("shows the parts in stock, and where they are the cheapest", async () => {
    render(await ShopPage(propsOf("hacom")));

    expect(screen.getByText("62 parts in stock · Newest price of 2026-12-26")).toBeInTheDocument();
    expect(screen.getByText(/Hacom sells more than this list/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Visit hacom.vn/ })).toHaveAttribute(
      "href",
      "https://hacom.vn"
    );

    const rowOf = (name: string) => screen.getByRole("link", { name }).closest("li")!;
    expect(within(rowOf("Part a")).queryByText(/shops/)).not.toBeInTheDocument();
    expect(within(rowOf("Part b")).getByText("Cheapest of 3 shops")).toBeInTheDocument();
    expect(within(rowOf("Part c")).getByText("In stock at 2 shops")).toBeInTheDocument();
  });

  it("keeps the kind in the address, and ignores an unknown one", async () => {
    render(await ShopPage(propsOf("hacom", { part: "cpu" })));
    expect(screen.getByRole("link", { name: "CPU 2" })).toHaveAttribute("aria-current");
    expect(asked.at(-1)!.searchParams.get("part")).toBe("cpu");

    await ShopPage(propsOf("hacom", { part: "nothing" }));
    expect(asked.at(-1)!.searchParams.has("part")).toBe(false);
  });

  it("goes back to the last page", async () => {
    await expect(ShopPage(propsOf("hacom", { part: "cpu", page: "9" }))).rejects.toThrow(
      "REDIRECT /shop/hacom?part=cpu"
    );
  });

  it("says that a shop has no recent price, and leaves it out of the search engines", async () => {
    render(await ShopPage(propsOf("gearvn")));
    expect(screen.getByText(/no recent price of GearVN/)).toBeInTheDocument();

    expect(await generateMetadata(propsOf("gearvn"))).toMatchObject({ robots: { index: false } });
    expect(await generateMetadata(propsOf("hacom"))).not.toHaveProperty("robots");
  });

  it("does not find an unknown shop", async () => {
    await expect(ShopPage(propsOf("nothing"))).rejects.toThrow("NOT_FOUND");
  });
});

describe("ShopsPage", () => {
  it("lists the shops, also the one without prices", async () => {
    render(await ShopsPage());

    expect(screen.getByRole("link", { name: "62 parts in stock" })).toHaveAttribute(
      "href",
      "/shop/hacom"
    );
    expect(screen.getByRole("link", { name: "GearVN" })).toBeInTheDocument();
    expect(screen.getByText("We have no recent price of this shop.")).toBeInTheDocument();
  });
});

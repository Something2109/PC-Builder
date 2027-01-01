import { Products } from "@pc-builder/shared/part";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { getPart } from "@/features/part/server";

import PartPage, { generateMetadata as generatePartMetadata } from "./[slug]/page";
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

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  process.env.BACKEND_HOST = "http://backend";
  fetchMock.mockReset();
  fetchMock.mockImplementation(async () => Response.json({ total: 120, list: [] }));
  vi.stubGlobal("fetch", fetchMock);
});

const articles = () => screen.queryByText("articles about cpu");

describe("PartListPage", () => {
  const show = async (query: Record<string, string>, part: Products = Products.CPU) =>
    render(
      await PartListPage({
        params: Promise.resolve({ part }),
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

  it("requests group=true for RAM only and still shows articles on the first page", async () => {
    await show({}, Products.RAM);
    const ramUrl = new URL(String(fetchMock.mock.calls[0][0]));
    expect(ramUrl.pathname).toBe("/api/part/ram");
    expect(ramUrl.searchParams.get("group")).toBe("true");
    expect(screen.getByText("articles about ram")).toBeInTheDocument();

    fetchMock.mockClear();
    await show({ group: "true" }, Products.CPU);
    const cpuUrl = new URL(String(fetchMock.mock.calls[0][0]));
    expect(cpuUrl.pathname).toBe("/api/part/cpu");
    expect(cpuUrl.searchParams.has("group")).toBe(false);
  });
});

it("leads to the articles from the page of a part", async () => {
  vi.mocked(getPart).mockResolvedValue({ id: "p1", name: "Ryzen 5" } as never);
  render(await PartPage({ params: Promise.resolve({ part: Products.CPU, slug: "ryzen-5" }) }));
  expect(articles()).toBeInTheDocument();
});

describe("PartPage variants", () => {
  const variants = [
    {
      id: "r1",
      slug: "ram-code-a",
      code_name: "CODE-A",
      latency: [30, 38, 38, 96],
      voltage: 1.35,
      price: 3000000,
    },
    {
      id: "r2",
      slug: "ram-code-b",
      code_name: "CODE-B",
      latency: [36, 36, 36, 96],
      voltage: 1.35,
      price: 2900000,
    },
  ];

  it("sets canonical URL to the first variant when variants are present", async () => {
    vi.mocked(getPart).mockResolvedValue({
      id: "r2",
      name: "Trident Z5 32GB",
      variants,
    } as never);

    const metadata = await generatePartMetadata({
      params: Promise.resolve({ part: Products.RAM, slug: "ram-code-b" }),
    });
    expect(metadata.alternates?.canonical).toBe("/part/ram/ram-code-a");
  });

  it("keeps the page slug as canonical when there are no variants", async () => {
    vi.mocked(getPart).mockResolvedValue({ id: "p1", name: "Ryzen 5" } as never);

    const metadata = await generatePartMetadata({
      params: Promise.resolve({ part: Products.CPU, slug: "ryzen-5" }),
    });
    expect(metadata.alternates?.canonical).toBe("/part/cpu/ryzen-5");
  });

  it("renders the variants section on the detail page", async () => {
    vi.mocked(getPart).mockResolvedValue({
      id: "r2",
      name: "Trident Z5 32GB",
      variants,
    } as never);

    render(await PartPage({ params: Promise.resolve({ part: Products.RAM, slug: "ram-code-b" }) }));
    expect(screen.getByRole("heading", { name: "Variants" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "CODE-A" })).toHaveAttribute(
      "href",
      "/part/ram/ram-code-a"
    );
  });
});

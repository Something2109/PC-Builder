import { RetailOffer, RetailOffers } from "@pc-builder/shared/retailer/Product";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import BuildTotal from "./BuildTotal";
import PartOffers from "./PartOffers";

const get = vi.hoisted(() => vi.fn());

vi.mock("@/lib/axios", () => ({ default: { get } }));

const offer = (price: number, retailer: string, availability = true): RetailOffer => ({
  ...{ price, retailer, availability, name: `Part of ${retailer}` },
  link: `https://${retailer}.example/a`,
  updatedAt: "2026-12-25T10:00:00.000Z",
});

function show(children: ReactNode, offers?: RetailOffers) {
  if (offers) get.mockResolvedValue({ data: offers });
  else get.mockRejectedValue(new Error("down"));

  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}>{children}</QueryClientProvider>);
}

beforeEach(() => {
  get.mockReset();
  localStorage.clear();
});

describe("PartOffers", () => {
  it("lists the shops with the date of their price", async () => {
    show(<PartOffers partId="a" />, { a: [offer(1500000, "one"), offer(900000, "two", false)] });

    expect(await screen.findByRole("link", { name: "one" })).toHaveAttribute(
      "href",
      "https://one.example/a"
    );
    expect(screen.getByText("1.500.000 ₫")).toBeInTheDocument();
    expect(screen.getByText("Out of stock")).toBeInTheDocument();
    expect(screen.getAllByText("Price of 2026-12-25")).toHaveLength(2);
  });

  it("names the shops we follow, with a link to their page", async () => {
    show(<PartOffers partId="a" />, { a: [offer(1500000, "hacom"), offer(2000000, "one")] });

    expect(await screen.findByRole("link", { name: "Hacom" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "All parts at Hacom" })).toHaveAttribute(
      "href",
      "/shop/hacom"
    );
    expect(screen.getAllByRole("link", { name: /^All parts at/ })).toHaveLength(1);
  });

  it("tells when nobody sells the part, and when the prices cannot be read", async () => {
    show(<PartOffers partId="a" />, {});
    expect(await screen.findByText(/No shop has a price/)).toBeInTheDocument();

    show(<PartOffers partId="a" />);
    expect(await screen.findByText("Could not load the prices.")).toBeInTheDocument();
  });
});

describe("BuildTotal", () => {
  it("adds every part, and says how many have no price", async () => {
    show(<BuildTotal partIds={["b", "a", "a"]} />, { a: [offer(1000000, "one")] });

    expect(await screen.findByText("2.000.000 ₫")).toBeInTheDocument();
    expect(screen.getByText(/Without 1 part /)).toBeInTheDocument();
    // Each part is asked once.
    expect(get).toHaveBeenCalledExactlyOnceWith("/retail/offers", { params: { parts: "a,b" } });
  });

  it("does not show a wrong total when the prices cannot be read", async () => {
    show(<BuildTotal partIds={["a"]} />);

    expect(await screen.findByText("Could not load the prices")).toBeInTheDocument();
    expect(screen.queryByText(/₫/)).not.toBeInTheDocument();
  });

  it("asks nothing for an empty build", () => {
    show(<BuildTotal partIds={[]} />, {});
    expect(get).not.toHaveBeenCalled();
  });
});

describe("BuildBudget", () => {
  const offers = { a: [offer(3000000, "one")] };

  it("tells what is left, then how much is over, and remembers the budget", async () => {
    show(<BuildTotal partIds={["a"]} withBudget />, offers);
    const input = await screen.findByLabelText("Budget (₫)");
    await screen.findByText("3.000.000 ₫");

    fireEvent.change(input, { target: { value: "5000000" } });
    expect(screen.getByText("2.000.000 ₫ left")).toBeInTheDocument();

    fireEvent.change(input, { target: { value: "2500000" } });
    expect(screen.getByText("500.000 ₫ over the budget")).toBeInTheDocument();
    expect(localStorage.getItem("pc-builder:budget")).toBe("2500000");
  });

  it("compares nothing when the prices cannot be read", async () => {
    localStorage.setItem("pc-builder:budget", "5000000");
    show(<BuildTotal partIds={["a"]} withBudget />);

    expect(await screen.findByText("Could not load the prices")).toBeInTheDocument();
    expect(screen.getByLabelText("Budget (₫)")).toHaveValue(5000000);
    expect(screen.queryByText(/left|over the budget/)).not.toBeInTheDocument();
  });

  it("is not on a shared build", async () => {
    show(<BuildTotal partIds={["a"]} />, offers);
    await screen.findByText("3.000.000 ₫");
    expect(screen.queryByLabelText("Budget (₫)")).not.toBeInTheDocument();
  });
});

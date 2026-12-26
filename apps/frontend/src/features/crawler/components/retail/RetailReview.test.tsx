import { MatchStatus } from "@pc-builder/shared/retailer/Product";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import axiosInstance from "@/lib/axios";

import RetailReview from "./RetailReview";

vi.mock("@/lib/axios", () => ({ default: { get: vi.fn(), post: vi.fn() } }));

const api = vi.mocked(axiosInstance);
const link = "https://shop.example/a";

describe("RetailReview", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    const product = {
      ...{ link, name: "Shop CPU", price: 1000, availability: true, retailer: "shop" },
      ...{ product: "cpu", status: MatchStatus.REVIEW, part: null },
      candidates: [{ id: "p1", name: "Part one", slug: "one", score: 0.8 }],
    };
    api.get.mockResolvedValue({
      data: { data: [product], total: 1, page: 1, limit: 10, totalPages: 1 },
    });
    api.post.mockResolvedValue({ data: { checked: 4, changed: 2 } });

    render(
      <QueryClientProvider client={new QueryClient()}>
        <RetailReview />
      </QueryClientProvider>
    );
  });

  it("starts with the products to review", async () => {
    await screen.findByText("Shop CPU");

    expect(api.get.mock.calls[0][1]?.params).toMatchObject({ status: MatchStatus.REVIEW });
  });

  it.each([
    ["Part one (80%)", "p1"],
    ["None of these", null],
  ])("saves the answer: %s", async (label, partId) => {
    fireEvent.click(await screen.findByText(label));

    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith("/retail/decision", { link, partId })
    );
    expect(await screen.findByText("Answer saved.")).toBeTruthy();
  });

  it("matches again", async () => {
    fireEvent.click(screen.getByText("Match again"));

    expect(await screen.findByText("Checked 4 products, 2 changed.")).toBeTruthy();
  });
});

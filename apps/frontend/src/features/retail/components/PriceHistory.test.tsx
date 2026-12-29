import type { PriceHistory as History } from "@pc-builder/shared/retailer/history";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import PriceHistory from "./PriceHistory";

const get = vi.hoisted(() => vi.fn());

vi.mock("@/lib/axios", () => ({ default: { get } }));

function show(partId: string, history: History) {
  get.mockResolvedValue({ data: history });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <PriceHistory partId={partId} />
    </QueryClientProvider>
  );
}

beforeEach(() => {
  get.mockReset();
});

describe("PriceHistory", () => {
  it("renders nothing when there are fewer than two known prices", async () => {
    const { container } = show("a", {
      points: [
        { date: "2026-12-01", price: 1500000 },
        { date: "2026-12-05", price: null },
      ],
      until: "2026-12-10",
    });

    await vi.waitFor(() => expect(get).toHaveBeenCalledOnce());
    expect(container).toBeEmptyDOMElement();
  });

  it("shows a price decrease summary, lowest price, and expandable table", async () => {
    const user = userEvent.setup();
    show("a", {
      points: [
        { date: "2026-12-01", price: 2000000 },
        { date: "2026-12-10", price: 1500000 },
      ],
      until: "2026-12-20",
    });

    expect(await screen.findByRole("heading", { name: "Price history" })).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith("/retail/history", { params: { part: "a" } });
    expect(screen.getByText(/▼ Down 25%/)).toBeInTheDocument();
    expect(screen.getByText(/from 2\.000\.000 ₫\./)).toBeInTheDocument();
    expect(screen.getByText(/Lowest: 1\.500\.000 ₫ on 2026-12-10\./)).toBeInTheDocument();

    await user.click(screen.getByText("Show as a table"));
    expect(screen.getByRole("table")).toBeVisible();
    expect(screen.getByRole("cell", { name: "2026-12-01" })).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "2.000.000 ₫" })).toBeInTheDocument();
  });

  it("shows a price increase when the latest price is higher", async () => {
    show("a", {
      points: [
        { date: "2026-12-01", price: 1000000 },
        { date: "2026-12-10", price: 1500000 },
      ],
      until: "2026-12-20",
    });

    expect(await screen.findByText(/▲ Up 50%/)).toBeInTheDocument();
  });

  it("omits change text and shows Out of stock when the latest point has no price", async () => {
    show("a", {
      points: [
        { date: "2026-12-01", price: 2000000 },
        { date: "2026-12-05", price: 1800000 },
        { date: "2026-12-10", price: null },
      ],
      until: "2026-12-20",
    });

    expect(await screen.findByRole("heading", { name: "Price history" })).toBeInTheDocument();
    expect(screen.queryByText(/Down|Up/)).not.toBeInTheDocument();
    expect(screen.getByText(/Lowest: 1\.800\.000 ₫ on 2026-12-05\./)).toBeInTheDocument();
    expect(screen.getByText("Out of stock")).toBeInTheDocument();
  });

  it("supports keyboard and pointer scrubbing on the history slider", async () => {
    show("a", {
      points: [
        { date: "2026-12-01", price: 2000000 },
        { date: "2026-12-11", price: 1500000 },
      ],
      until: "2026-12-21",
    });

    const slider = await screen.findByRole("slider", { name: "Price history" });
    expect(slider).toHaveAttribute("aria-valuenow", "1");
    expect(slider).toHaveAttribute("aria-valuetext", "2026-12-11: 1.500.000 ₫");

    fireEvent.focus(slider);
    expect(screen.getByText("From 2026-12-11")).toBeInTheDocument();

    fireEvent.keyDown(slider, { key: "ArrowLeft" });
    expect(slider).toHaveAttribute("aria-valuenow", "0");
    expect(screen.getByText("From 2026-12-01")).toBeInTheDocument();

    fireEvent.keyDown(slider, { key: "ArrowRight" });
    expect(slider).toHaveAttribute("aria-valuenow", "1");
    expect(screen.getByText("From 2026-12-11")).toBeInTheDocument();

    fireEvent.blur(slider);
    expect(screen.queryByText("From 2026-12-11")).not.toBeInTheDocument();

    vi.spyOn(slider, "getBoundingClientRect").mockReturnValue({
      left: 0,
      width: 200,
      top: 0,
      right: 200,
      bottom: 100,
      height: 100,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });

    fireEvent.pointerMove(slider, { clientX: 10 });
    expect(slider).toHaveAttribute("aria-valuenow", "0");
    expect(screen.getByText("From 2026-12-01")).toBeInTheDocument();

    fireEvent.pointerLeave(slider);
    expect(screen.queryByText("From 2026-12-01")).not.toBeInTheDocument();
  });
});

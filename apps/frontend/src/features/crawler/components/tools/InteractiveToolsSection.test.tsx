import { Products, ScraperType } from "@pc-builder/shared/crawler";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import InteractiveToolsSection from "./InteractiveToolsSection";

const get = vi.hoisted(() => vi.fn());

vi.mock("@/lib/axios", () => ({ default: { get } }));

function show() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <InteractiveToolsSection />
    </QueryClientProvider>
  );
}

beforeEach(() => {
  get.mockReset();
});

describe("InteractiveToolsSection", () => {
  it("shows a loading state and then renders the tools with loaded scrapers", async () => {
    let resolveScrapers: (value: unknown) => void = () => {};
    get.mockReturnValue(
      new Promise((resolve) => {
        resolveScrapers = resolve;
      })
    );
    show();

    expect(screen.getByRole("heading", { name: "On-Demand Tools" })).toBeInTheDocument();
    expect(screen.getByText("Loading tools...")).toBeInTheDocument();

    resolveScrapers({
      data: [
        {
          name: "hacom",
          domain: "https://hacom.example",
          type: ScraperType.SELLERS,
          supportedProducts: [Products.CPU],
        },
      ],
    });

    expect(await screen.findByRole("button", { name: "Manual Extract" })).toBeInTheDocument();
    expect(
      screen.getByRole("option", { name: "HACOM (https://hacom.example)" })
    ).toBeInTheDocument();
  });
});

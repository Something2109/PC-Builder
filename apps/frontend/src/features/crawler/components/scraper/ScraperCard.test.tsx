import {
  CrawlState,
  CrawlerSession,
  Products,
  ScraperInfo,
  ScraperType,
} from "@pc-builder/shared/crawler";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import ScraperCard from "./ScraperCard";

const partsScraper: ScraperInfo = {
  name: "amd",
  domain: "https://amd.example",
  type: ScraperType.PARTS,
  supportedProducts: [Products.CPU, Products.GPU],
};

const sellerScraper: ScraperInfo = {
  name: "hacom",
  domain: "https://hacom.example",
  type: ScraperType.SELLERS,
  supportedProducts: [Products.CPU],
};

const crawlingSession: CrawlerSession = {
  name: "amd",
  domain: "https://amd.example",
  type: ScraperType.PARTS,
  products: [Products.CPU],
  state: CrawlState.CRAWLING,
  progress: { init: 1, fetch: 0, extract: 0, parse: 0, success: 0, failed: 0 },
  errors: [],
  startTime: "2026-12-25T10:00:00.000Z",
};

describe("ScraperCard", () => {
  it("shows scraper metadata, toggles products, skips known parts, and calls onStart", async () => {
    const onStart = vi.fn(async () => {});
    render(
      <ScraperCard
        scraper={partsScraper}
        actionInProgress={null}
        onStart={onStart}
        onStop={vi.fn(async () => {})}
      />
    );

    expect(screen.getByRole("heading", { name: "amd" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "https://amd.example" })).toHaveAttribute(
      "href",
      "https://amd.example"
    );
    expect(screen.getByText(ScraperType.PARTS)).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: Products.GPU }));
    await userEvent.click(
      screen.getByRole("checkbox", { name: "Skip the products already saved" })
    );
    await userEvent.click(screen.getByRole("button", { name: "Start Background Crawl" }));

    expect(onStart).toHaveBeenCalledExactlyOnceWith("amd", [Products.CPU], true);

    await userEvent.click(screen.getByRole("button", { name: Products.CPU }));
    expect(screen.getByRole("button", { name: "Start Background Crawl" })).toBeDisabled();
  });

  it("hides the skip-known checkbox for seller scrapers", () => {
    render(
      <ScraperCard
        scraper={sellerScraper}
        actionInProgress={null}
        onStart={vi.fn(async () => {})}
        onStop={vi.fn(async () => {})}
      />
    );

    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  });

  it("shows generic message and disables Start when no products are supported", () => {
    render(
      <ScraperCard
        scraper={{ ...sellerScraper, supportedProducts: [] }}
        actionInProgress={null}
        onStart={vi.fn(async () => {})}
        onStop={vi.fn(async () => {})}
      />
    );

    expect(screen.getByText("No specific products specified (generic crawl)")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Start Background Crawl" })).toBeDisabled();
  });

  it("disables configuration and offers Stop Crawl while crawling", async () => {
    const onStop = vi.fn(async () => {});
    render(
      <ScraperCard
        scraper={partsScraper}
        session={crawlingSession}
        actionInProgress={null}
        onStart={vi.fn(async () => {})}
        onStop={onStop}
      />
    );

    expect(screen.getByText("Crawling...")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: Products.CPU })).toBeDisabled();
    expect(screen.getByRole("checkbox")).toBeDisabled();

    await userEvent.click(screen.getByRole("button", { name: "Stop Crawl" }));
    expect(onStop).toHaveBeenCalledExactlyOnceWith("amd");
  });

  it("disables action buttons only for the scraper whose action is in progress", () => {
    render(
      <ScraperCard
        scraper={partsScraper}
        actionInProgress="start-amd"
        onStart={vi.fn(async () => {})}
        onStop={vi.fn(async () => {})}
      />
    );
    expect(screen.getByRole("button", { name: "Start Background Crawl" })).toBeDisabled();

    render(
      <ScraperCard
        scraper={sellerScraper}
        actionInProgress="start-amd"
        onStart={vi.fn(async () => {})}
        onStop={vi.fn(async () => {})}
      />
    );
    expect(screen.getAllByRole("button", { name: "Start Background Crawl" })[1]).toBeEnabled();
  });
});

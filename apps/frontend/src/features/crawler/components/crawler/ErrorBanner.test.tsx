import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { CrawlerControlProvider, useCrawlerControl } from "../../hooks/useCrawlerControl";
import ErrorBanner from "./ErrorBanner";

function ErrorTrigger({ message }: { message: string }) {
  const { setError } = useCrawlerControl();
  return (
    <button type="button" onClick={() => setError(message)}>
      Trigger
    </button>
  );
}

function show() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <CrawlerControlProvider>
        <ErrorTrigger message="Crawler failed to start" />
        <ErrorBanner />
      </CrawlerControlProvider>
    </QueryClientProvider>
  );
}

describe("ErrorBanner", () => {
  it("renders nothing when there is no error", () => {
    show();

    expect(screen.queryByText("Crawler failed to start")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "✕" })).not.toBeInTheDocument();
  });

  it("shows the error message and dismisses it when clicked", async () => {
    show();

    await userEvent.click(screen.getByRole("button", { name: "Trigger" }));
    expect(screen.getByText("Crawler failed to start")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "✕" }));
    expect(screen.queryByText("Crawler failed to start")).not.toBeInTheDocument();
  });
});

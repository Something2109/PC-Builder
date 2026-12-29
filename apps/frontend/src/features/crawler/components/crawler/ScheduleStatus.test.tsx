import { CrawlSchedule } from "@pc-builder/shared/crawler";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import ScheduleStatus from "./ScheduleStatus";

const get = vi.hoisted(() => vi.fn());

vi.mock("@/lib/axios", () => ({ default: { get } }));

function show(schedule?: CrawlSchedule) {
  if (schedule) get.mockResolvedValue({ data: schedule });
  else get.mockReturnValue(new Promise(() => {}));

  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <ScheduleStatus />
    </QueryClientProvider>
  );
}

beforeEach(() => {
  get.mockReset();
});

describe("ScheduleStatus", () => {
  it("renders nothing before the schedule loads", () => {
    const { container } = show();

    expect(container).toBeEmptyDOMElement();
  });

  it("shows the schedule configuration error", async () => {
    show({ next: null, shops: [], running: false, error: "Invalid CRAWL_TIME" });

    expect(
      await screen.findByText("The daily crawl is off. Invalid CRAWL_TIME")
    ).toBeInTheDocument();
  });

  it("says how to enable the schedule when next is null", async () => {
    show({ next: null, shops: [], running: false });

    expect(
      await screen.findByText("The daily crawl is off. Set CRAWL_TIME to turn it on.")
    ).toBeInTheDocument();
  });

  it("shows the next run in Vietnam time and the shops", async () => {
    show({ next: "2026-12-25T02:30:00.000Z", shops: ["hacom", "anphat"], running: false });

    expect(
      await screen.findByText(/Next daily crawl:.*09:30.*in Vietnam \(hacom, anphat\)/)
    ).toBeInTheDocument();
  });

  it("says when the daily crawl is currently running", async () => {
    show({ next: "2026-12-25T02:30:00.000Z", shops: ["hacom"], running: true });

    expect(
      await screen.findByText(/The daily crawl is running\. Next one:.*in Vietnam \(hacom\)/)
    ).toBeInTheDocument();
  });
});

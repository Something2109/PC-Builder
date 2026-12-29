import { LearnerLogRecord, Products } from "@pc-builder/shared/part";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { LearnerLogsTab } from "./LearnerLogsTab";

const axiosMock = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
}));

vi.mock("@/lib/axios", () => ({ default: axiosMock }));

const autoLog: LearnerLogRecord = {
  id: 1,
  product: Products.CPU,
  info: "",
  attribute: "brand",
  raw_key: "hang_sx",
  normalized_key: "hangsx",
  match_type: "fuzzy",
  match_score: 0.91,
  status: "auto",
  createdAt: "2026-12-01T00:00:00.000Z",
  updatedAt: "2026-12-01T00:00:00.000Z",
};

const approvedLog: LearnerLogRecord = {
  ...autoLog,
  id: 2,
  raw_key: "ten_sp",
  status: "approved",
};

const page = (data: LearnerLogRecord[]) => ({
  data: { data, total: data.length, page: 1, totalPages: 1 },
});

function show(onSelect = vi.fn()) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <LearnerLogsTab onSelect={onSelect} />
    </QueryClientProvider>
  );
  return { onSelect };
}

beforeEach(() => {
  axiosMock.get.mockReset();
  axiosMock.post.mockReset();
});

describe("LearnerLogsTab", () => {
  it("shows loading and empty states", async () => {
    axiosMock.get.mockReturnValueOnce(new Promise(() => {}));
    const { unmount } = render(
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <LearnerLogsTab onSelect={vi.fn()} />
      </QueryClientProvider>
    );
    expect(screen.getByText("Loading learning logs...")).toBeInTheDocument();
    unmount();

    axiosMock.get.mockResolvedValue(page([]));
    show();
    expect(await screen.findByText("No learning events found in history.")).toBeInTheDocument();
  });

  it("shows Approve and Reject only for auto logs and does not select the row when clicked", async () => {
    axiosMock.get.mockResolvedValue(page([autoLog, approvedLog]));
    axiosMock.post.mockResolvedValue({});
    const { onSelect } = show();

    expect(await screen.findByText("hang_sx")).toBeInTheDocument();
    expect(screen.getByText("ten_sp")).toBeInTheDocument();
    expect(screen.getByText("Reviewed")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Approve" }));
    await waitFor(() =>
      expect(axiosMock.post).toHaveBeenCalledWith("/alias/learner/logs/1/approve")
    );
    expect(await screen.findByText("Learner log reviewed!")).toBeInTheDocument();
    expect(onSelect).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: "Reject" }));
    await waitFor(() =>
      expect(axiosMock.post).toHaveBeenCalledWith("/alias/learner/logs/1/reject")
    );
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("calls onSelect with alias fields when a row is clicked", async () => {
    axiosMock.get.mockResolvedValue(page([autoLog]));
    const { onSelect } = show();

    await userEvent.click(await screen.findByText("hang_sx"));
    expect(onSelect).toHaveBeenCalledExactlyOnceWith({
      product: Products.CPU,
      info: "",
      attribute: "brand",
      alias: "hang_sx",
    });
  });

  it("filters logs by status", async () => {
    axiosMock.get.mockResolvedValue(page([autoLog]));
    show();
    await screen.findByText("hang_sx");

    await userEvent.selectOptions(screen.getByLabelText("Status"), "auto");
    await waitFor(() =>
      expect(axiosMock.get).toHaveBeenLastCalledWith("/alias/learner/logs", {
        params: expect.objectContaining({ status: "auto", page: 1 }),
      })
    );
  });
});

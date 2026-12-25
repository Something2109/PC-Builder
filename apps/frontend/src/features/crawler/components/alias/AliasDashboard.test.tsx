import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import axiosInstance from "@/lib/axios";

import AliasDashboard from "./AliasDashboard";

vi.mock("@/lib/axios", () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

const api = vi.mocked(axiosInstance);
const page = (row: object) => ({
  data: { data: [row], total: 1, page: 1, limit: 10, totalPages: 1 },
});
const target = { product: "basic", info: "", attribute: "brand" };

describe("AliasDashboard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.get.mockImplementation(async (url: string) =>
      url === "/alias"
        ? page({ ...target, id: 7, alias: "maker", source: "manual" })
        : page({ ...target, id: 3, raw_key: "Made by", match_score: 50, status: "auto" })
    );
    api.put.mockResolvedValue({ data: {} });
    api.post.mockResolvedValue({ data: {} });

    render(
      <QueryClientProvider client={new QueryClient()}>
        <AliasDashboard />
      </QueryClientProvider>
    );
  });

  it("updates the selected alias", async () => {
    fireEvent.click(await screen.findByText("maker"));
    fireEvent.submit((await screen.findByDisplayValue("maker")).closest("form")!);

    await waitFor(() =>
      expect(api.put).toHaveBeenCalledWith("/alias/7", { ...target, alias: "maker" })
    );
    expect(await screen.findByText("Alias saved successfully!")).toBeTruthy();
  });

  it("opens the form with the selected learner log", async () => {
    fireEvent.click(screen.getByText("Learner Logs"));
    fireEvent.click(await screen.findByText("Made by"));

    expect(await screen.findByDisplayValue("Made by")).toBeTruthy();
  });

  it("approves a learner log", async () => {
    fireEvent.click(screen.getByText("Learner Logs"));
    fireEvent.click(await screen.findByText("Approve"));

    await waitFor(() => expect(api.post).toHaveBeenCalledWith("/alias/learner/logs/3/approve"));
  });
});

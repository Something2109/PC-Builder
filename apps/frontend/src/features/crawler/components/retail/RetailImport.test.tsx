import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import axiosInstance from "@/lib/axios";

import RetailImport from "./RetailImport";

vi.mock("@/lib/axios", () => ({ default: { get: vi.fn(), post: vi.fn() } }));

const api = vi.mocked(axiosInstance);
const counts = { matched: 1, review: 2, unmatched: 0, approved: 0, rejected: 0 };

const choose = (content: BlobPart) =>
  fireEvent.change(screen.getByLabelText("CSV file"), {
    target: { files: [new File([content], "prices.csv")] },
  });
const list = (rows: number) =>
  ["product,name,price,link"]
    .concat(Array.from({ length: rows }, (_, i) => `cpu,CPU ${i},1000000,https://a.example/${i}`))
    .join("\n");

describe("RetailImport", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.post.mockResolvedValue({ data: counts });

    render(
      <QueryClientProvider client={new QueryClient()}>
        <RetailImport />
      </QueryClientProvider>
    );
  });

  it("shows the mistakes, and saves only the good rows once asked", async () => {
    choose(`${list(1)}\ncpu,Bad,free,https://a.example/bad`);

    expect(await screen.findByText(/Line 3: The price "free"/)).toBeTruthy();
    expect(api.post).not.toHaveBeenCalled();

    fireEvent.click(screen.getByText("Import 1 product"));

    expect((await screen.findByRole("status")).textContent).toContain("1 linked, 2 to review");
    expect(api.post).toHaveBeenCalledWith("/retail/import", {
      items: [expect.objectContaining({ name: "CPU 0", price: 1000000 })],
    });
  });

  it("sends a long list in batches", async () => {
    choose(list(501));
    fireEvent.click(await screen.findByText("Import 501 products"));

    expect((await screen.findByRole("status")).textContent).toContain("2 linked, 4 to review");
    expect(api.post).toHaveBeenCalledTimes(2);
  });

  it("keeps the list after a failure, to send it again", async () => {
    api.post.mockRejectedValue(new Error("down"));
    choose(list(1));
    fireEvent.click(await screen.findByText("Import 1 product"));

    expect(await screen.findByText(/The import stopped/)).toBeTruthy();
    await waitFor(() => expect(screen.getByText("Import 1 product")).toBeTruthy());
  });

  it("refuses a file in another encoding", async () => {
    choose(new Uint8Array([0x54, 0xea, 0x6e]));

    expect(await screen.findByText(/CSV UTF-8/)).toBeTruthy();
  });
});

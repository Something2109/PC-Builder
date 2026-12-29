import { AliasRecord, Products } from "@pc-builder/shared/part";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AliasDraft, AliasesTab } from "./AliasesTab";

const axiosMock = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  put: vi.fn(),
  delete: vi.fn(),
}));

vi.mock("@/lib/axios", () => ({ default: axiosMock }));

const record: AliasRecord = {
  id: 7,
  product: Products.MAIN,
  info: "",
  attribute: "brand",
  alias: "nha_san_xuat",
  source: "manual",
  frequency: 3,
  confidence: 1,
  createdAt: "2026-12-01T00:00:00.000Z",
  updatedAt: "2026-12-01T00:00:00.000Z",
};

const page = (data: AliasRecord[]) => ({
  data: { data, total: data.length, page: 1, totalPages: 1 },
});

function show(initialDraft: AliasDraft | null = null) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  function Wrapper() {
    const [draft, setDraft] = useState<AliasDraft | null>(initialDraft);
    return <AliasesTab draft={draft} onDraftChange={setDraft} />;
  }
  return render(
    <QueryClientProvider client={client}>
      <Wrapper />
    </QueryClientProvider>
  );
}

beforeEach(() => {
  axiosMock.get.mockReset();
  axiosMock.post.mockReset();
  axiosMock.put.mockReset();
  axiosMock.delete.mockReset();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("AliasesTab", () => {
  it("shows loading and empty states", async () => {
    axiosMock.get.mockReturnValueOnce(new Promise(() => {}));
    const { unmount } = show();
    expect(screen.getByText("Loading alias mappings...")).toBeInTheDocument();
    unmount();

    axiosMock.get.mockResolvedValue(page([]));
    show();
    expect(await screen.findByText("No alias mappings found matching search.")).toBeInTheDocument();
  });

  it("renders alias rows and opens the edit form on row click", async () => {
    axiosMock.get.mockResolvedValue(page([record]));
    axiosMock.put.mockResolvedValue({});
    show();

    expect(await screen.findByText("nha_san_xuat")).toBeInTheDocument();
    expect(screen.getByText("basic")).toBeInTheDocument();
    expect(screen.getByText("MANUAL")).toBeInTheDocument();

    await userEvent.click(screen.getByText("nha_san_xuat"));
    expect(screen.getByRole("heading", { name: "Edit Custom Alias Mapping" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Save Changes" }));
    await waitFor(() =>
      expect(axiosMock.put).toHaveBeenCalledWith("/alias/7", {
        product: Products.MAIN,
        info: "",
        attribute: "brand",
        alias: "nha_san_xuat",
      })
    );
    expect(await screen.findByText("Alias saved successfully!")).toBeInTheDocument();
  });

  it("creates a new alias from the register button", async () => {
    axiosMock.get.mockResolvedValue(page([]));
    axiosMock.post.mockResolvedValue({});
    show();

    await userEvent.click(
      screen.getByRole("button", { name: "+ Register New Custom Alias Mapping" })
    );
    await userEvent.type(screen.getByPlaceholderText("e.g. usbports"), "my_alias");
    await userEvent.click(screen.getByRole("button", { name: "Register Alias" }));

    await waitFor(() =>
      expect(axiosMock.post).toHaveBeenCalledWith("/alias", {
        product: "basic",
        info: "",
        attribute: "product_name",
        alias: "my_alias",
      })
    );
    expect(await screen.findByText("Alias saved successfully!")).toBeInTheDocument();
  });

  it("confirms deletion without opening the row editor", async () => {
    const confirmSpy = vi
      .spyOn(window, "confirm")
      .mockReturnValueOnce(false)
      .mockReturnValueOnce(true);
    axiosMock.get.mockResolvedValue(page([record]));
    axiosMock.delete.mockResolvedValue({});
    show();

    await userEvent.click(await screen.findByRole("button", { name: "Delete" }));
    expect(confirmSpy).toHaveBeenCalledTimes(1);
    expect(axiosMock.delete).not.toHaveBeenCalled();
    expect(
      screen.queryByRole("heading", { name: "Edit Custom Alias Mapping" })
    ).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(axiosMock.delete).toHaveBeenCalledWith("/alias/7"));
    expect(await screen.findByText("Alias deleted successfully!")).toBeInTheDocument();
  });

  it("filters aliases by search text and product", async () => {
    axiosMock.get.mockResolvedValue(page([record]));
    show();
    await screen.findByText("nha_san_xuat");

    await userEvent.type(screen.getByLabelText("Search raw alias key"), "usb");
    await waitFor(() =>
      expect(axiosMock.get).toHaveBeenLastCalledWith("/alias", {
        params: expect.objectContaining({ alias: "usb", page: 1 }),
      })
    );

    await userEvent.selectOptions(screen.getByLabelText("Product"), Products.CPU);
    await waitFor(() =>
      expect(axiosMock.get).toHaveBeenLastCalledWith("/alias", {
        params: expect.objectContaining({ product: Products.CPU, alias: "usb", page: 1 }),
      })
    );
  });
});

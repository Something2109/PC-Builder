import { Products } from "@pc-builder/shared/part";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import AccessoryFilter from "./Accessory";

const get = vi.hoisted(() => vi.fn());

vi.mock("@/lib/axios", () => ({ default: { get } }));

function show(context = new URLSearchParams()) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <AccessoryFilter product={Products.ACCESSORY} context={context} />
    </QueryClientProvider>
  );
}

beforeEach(() => {
  get.mockReset();
});

describe("Accessory filter", () => {
  it("shows the accessory type filter toggle", () => {
    show();
    expect(screen.getByRole("button", { name: "Add Type Filter" })).toBeInTheDocument();
  });

  it("loads the accessory type selector when opened", async () => {
    get.mockResolvedValue({ data: { type: ["Cable", "Adapter"] } });
    show();

    await userEvent.click(screen.getByRole("button", { name: "Add Type Filter" }));

    expect(
      await screen.findByRole("button", { name: "Select Accessory Type" })
    ).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith(`/part/filter/${Products.ACCESSORY}/type`, {
      params: expect.any(URLSearchParams),
    });
  });

  it("starts open with values already in the URL context", async () => {
    get.mockResolvedValue({ data: { type: ["Cable", "Adapter"] } });
    show(new URLSearchParams({ type: "Cable" }));

    expect(
      await screen.findByRole("button", { name: "Select Accessory Type: Cable" })
    ).toBeInTheDocument();
  });
});

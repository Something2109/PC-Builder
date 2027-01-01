import { Products } from "@pc-builder/shared/part";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import CPUBlockFilter from "./CPUBlock";

const get = vi.hoisted(() => vi.fn());

vi.mock("@/lib/axios", () => ({ default: { get } }));

function show(context = new URLSearchParams()) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <CPUBlockFilter product={Products.CPU_BLOCK} context={context} />
    </QueryClientProvider>
  );
}

beforeEach(() => {
  get.mockReset();
});

describe("CPUBlock filter", () => {
  it("lists toggles for socket and plate", () => {
    show();

    expect(screen.getByRole("button", { name: "Add Socket Filter" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Plate Filter" })).toBeInTheDocument();
  });

  it("loads the plate material selector when opened", async () => {
    get.mockResolvedValue({ data: { plate: ["Copper", "Nickel"] } });
    show();

    await userEvent.click(screen.getByRole("button", { name: "Add Plate Filter" }));

    expect(
      await screen.findByRole("button", { name: "Select Plate Material" })
    ).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith(`/part/filter/${Products.CPU_BLOCK}/plate`, {
      params: expect.any(URLSearchParams),
    });
  });

  it("starts open with values already in the URL context", async () => {
    get.mockResolvedValue({ data: { socket: ["AM5"] } });
    show(new URLSearchParams({ socket: "AM5" }));

    expect(await screen.findByRole("button", { name: "Select Socket: AM5" })).toBeInTheDocument();
  });
});

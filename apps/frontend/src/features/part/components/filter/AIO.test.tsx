import { Products } from "@pc-builder/shared/part";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import AIOFilter from "./AIO";

const get = vi.hoisted(() => vi.fn());

vi.mock("@/lib/axios", () => ({ default: { get } }));

function show(context = new URLSearchParams()) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <AIOFilter product={Products.AIO} context={context} />
    </QueryClientProvider>
  );
}

beforeEach(() => {
  get.mockReset();
});

describe("AIO filter", () => {
  it("lists toggles for socket, form factor, and CPU plate", () => {
    show();

    expect(screen.getByRole("button", { name: "Add Socket Filter" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Form Factor Filter" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add CPU Plate Filter" })).toBeInTheDocument();
  });

  it("opens a filter and loads its selector when toggled", async () => {
    get.mockResolvedValue({ data: { socket: ["AM5", "LGA1700"] } });
    show();

    await userEvent.click(screen.getByRole("button", { name: "Add Socket Filter" }));

    expect(await screen.findByRole("button", { name: "Select Socket" })).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith(`/part/filter/${Products.AIO}/socket`, {
      params: expect.any(URLSearchParams),
    });

    await userEvent.click(screen.getByRole("button", { name: "Remove Filter" }));
    expect(screen.getByRole("button", { name: "Add Socket Filter" })).toBeInTheDocument();
  });

  it("starts open with values already in the URL context", async () => {
    get.mockResolvedValue({ data: { form_factor: ["240", "360"] } });
    show(new URLSearchParams({ form_factor: "360" }));

    expect(
      await screen.findByRole("button", { name: "Select Form Factor: 360" })
    ).toBeInTheDocument();
  });
});

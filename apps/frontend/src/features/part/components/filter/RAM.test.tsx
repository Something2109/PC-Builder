import { Products } from "@pc-builder/shared/part";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import RAMFilter from "./RAM";

const get = vi.hoisted(() => vi.fn());

vi.mock("@/lib/axios", () => ({ default: { get } }));

function show(context = new URLSearchParams()) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <RAMFilter product={Products.RAM} context={context} />
    </QueryClientProvider>
  );
}

beforeEach(() => {
  get.mockReset();
});

describe("RAM filter", () => {
  it("lists toggles for form factor, capacity, and interface", () => {
    show();

    expect(screen.getByRole("button", { name: "Add Form Factor Filter" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Capacity Filter" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Interface Filter" })).toBeInTheDocument();
  });

  it("loads selectors and renders capacity in GB", async () => {
    get.mockImplementation(async (url: string) => {
      if (url.endsWith("/form_factor")) return { data: { form_factor: ["DIMM"] } };
      if (url.endsWith("/interface")) return { data: { interface: ["DDR5"] } };
      if (url.endsWith("/capacity")) return { data: { capacity: [16, 64] } };
      return { data: {} };
    });
    show(new URLSearchParams({ capacity: "16" }));

    expect(await screen.findByDisplayValue("16 GB")).toBeInTheDocument();
    expect(screen.getByDisplayValue("64 GB")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Add Form Factor Filter" }));
    expect(
      await screen.findByRole("button", { name: "Select RAM Form Factor" })
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Add Interface Filter" }));
    expect(await screen.findByRole("button", { name: "Select RAM Interface" })).toBeInTheDocument();
  });
});

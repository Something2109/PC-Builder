import { Products } from "@pc-builder/shared/part";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import CPUFilter from "./CPU";

const get = vi.hoisted(() => vi.fn());

vi.mock("@/lib/axios", () => ({ default: { get } }));

function show(context = new URLSearchParams()) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <CPUFilter product={Products.CPU} context={context} />
    </QueryClientProvider>
  );
}

beforeEach(() => {
  get.mockReset();
});

describe("CPU filter", () => {
  it("lists toggles for every CPU filter attribute", () => {
    show();

    expect(screen.getByRole("button", { name: "Add Family Filter" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Socket Filter" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Total Cores Filter" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Total Threads Filter" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Base Frequency Filter" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Turbo Frequency Filter" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add L3 Cache Filter" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add TDP Filter" })).toBeInTheDocument();
  });

  it("loads the family selector when opened", async () => {
    get.mockResolvedValue({ data: { family: ["Ryzen 7", "Core i7"] } });
    show();

    await userEvent.click(screen.getByRole("button", { name: "Add Family Filter" }));
    expect(await screen.findByRole("button", { name: "Select Family" })).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith("/part/filter/cpu/family", {
      params: expect.any(URLSearchParams),
    });
  });

  it("loads the socket selector when opened", async () => {
    get.mockResolvedValue({ data: { socket: ["AM5", "LGA1700"] } });
    show();

    await userEvent.click(screen.getByRole("button", { name: "Add Socket Filter" }));
    expect(await screen.findByRole("button", { name: "Select Socket" })).toBeInTheDocument();
  });

  it("renders numeric range bounds for core count and TDP", async () => {
    get.mockImplementation(async (url: string) => {
      if (url.endsWith("/total_cores")) return { data: { total_cores: [4, 24] } };
      if (url.endsWith("/tdp")) return { data: { tdp: [35, 170] } };
      return { data: {} };
    });
    show(
      new URLSearchParams([
        ["total_cores", "4"],
        ["tdp", "35"],
      ])
    );

    expect(await screen.findAllByDisplayValue("4")).toHaveLength(2);
    expect(screen.getAllByDisplayValue("24")).toHaveLength(2);
    expect(screen.getAllByDisplayValue("35")).toHaveLength(2);
    expect(screen.getAllByDisplayValue("170")).toHaveLength(2);
  });

  it("renders frequency in GHz and L3 cache in MB", async () => {
    get.mockImplementation(async (url: string) => {
      if (url.endsWith("/base_frequency")) return { data: { base_frequency: [2.5, 4.7] } };
      if (url.endsWith("/L3_cache")) return { data: { L3_cache: [16, 96] } };
      return { data: {} };
    });
    show(
      new URLSearchParams([
        ["base_frequency", "2.5"],
        ["L3_cache", "16"],
      ])
    );

    expect(await screen.findByDisplayValue("2.5 GHz")).toBeInTheDocument();
    expect(screen.getByDisplayValue("4.7 GHz")).toBeInTheDocument();
    expect(screen.getByDisplayValue("16 MB")).toBeInTheDocument();
    expect(screen.getByDisplayValue("96 MB")).toBeInTheDocument();
  });
});

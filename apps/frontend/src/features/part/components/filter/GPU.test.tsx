import { Products } from "@pc-builder/shared/part";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import GPUFilter from "./GPU";

const get = vi.hoisted(() => vi.fn());

vi.mock("@/lib/axios", () => ({ default: { get } }));

function show(context = new URLSearchParams()) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <GPUFilter product={Products.GPU} context={context} />
    </QueryClientProvider>
  );
}

beforeEach(() => {
  get.mockReset();
});

describe("GPU filter", () => {
  it("lists toggles for every GPU filter attribute", () => {
    show();

    expect(screen.getByRole("button", { name: "Add Family Filter" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Base Frequency Filter" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Boost Frequency Filter" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Memory Size Filter" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Memory Type Filter" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Add Thermal Design Power Filter" })
    ).toBeInTheDocument();
  });

  it("renders frequency in MHz, memory size in GB, and TDP range bounds", async () => {
    get.mockImplementation(async (url: string) => {
      if (url.endsWith("/base_frequency")) return { data: { base_frequency: [1200, 2400] } };
      if (url.endsWith("/memory_size")) return { data: { memory_size: [8, 24] } };
      if (url.endsWith("/tdp")) return { data: { tdp: [115, 450] } };
      return { data: {} };
    });
    show(
      new URLSearchParams([
        ["base_frequency", "1200"],
        ["memory_size", "8"],
        ["tdp", "115"],
      ])
    );

    expect(await screen.findByDisplayValue("1200 MHz")).toBeInTheDocument();
    expect(screen.getByDisplayValue("2400 MHz")).toBeInTheDocument();
    expect(screen.getByDisplayValue("8 GB")).toBeInTheDocument();
    expect(screen.getByDisplayValue("24 GB")).toBeInTheDocument();
    expect(screen.getAllByDisplayValue("115")).toHaveLength(2);
    expect(screen.getAllByDisplayValue("450")).toHaveLength(2);
  });

  it("loads the family selector when opened", async () => {
    get.mockResolvedValue({ data: { family: ["GeForce RTX 40", "Radeon RX 7000"] } });
    show();

    await userEvent.click(screen.getByRole("button", { name: "Add Family Filter" }));
    expect(await screen.findByRole("button", { name: "Select Family" })).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith("/part/filter/gpu/family", {
      params: expect.any(URLSearchParams),
    });
  });

  it("loads the memory type selector when opened", async () => {
    get.mockResolvedValue({ data: { memory_type: ["GDDR6", "GDDR6X"] } });
    show();

    await userEvent.click(screen.getByRole("button", { name: "Add Memory Type Filter" }));
    expect(await screen.findByRole("button", { name: "Select Memory Type" })).toBeInTheDocument();
  });
});

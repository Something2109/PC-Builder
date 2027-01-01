import { Products } from "@pc-builder/shared/part";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import GraphicCardFilter from "./GraphicCard";

const get = vi.hoisted(() => vi.fn());

vi.mock("@/lib/axios", () => ({ default: { get } }));

function show(context = new URLSearchParams()) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <GraphicCardFilter product={Products.GRAPHIC_CARD} context={context} />
    </QueryClientProvider>
  );
}

beforeEach(() => {
  get.mockReset();
});

describe("GraphicCard filter", () => {
  it("lists toggles for dimensions, frequencies, and minimum PSU", () => {
    show();

    expect(screen.getByRole("button", { name: "Add Length Filter" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Base Frequency Filter" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Boost Frequency Filter" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Width Filter" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Height Filter" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Minimum PSU Filter" })).toBeInTheDocument();
  });

  it("renders length in mm, frequency in MHz, and numeric minimum PSU bounds", async () => {
    get.mockImplementation(async (url: string) => {
      if (url.endsWith("/length")) return { data: { length: [200, 350] } };
      if (url.endsWith("/boost_frequency")) return { data: { boost_frequency: [2100, 2700] } };
      if (url.endsWith("/minimum_psu")) return { data: { minimum_psu: [550, 850] } };
      return { data: {} };
    });
    show(
      new URLSearchParams([
        ["length", "200"],
        ["boost_frequency", "2100"],
        ["minimum_psu", "550"],
      ])
    );

    expect(await screen.findByDisplayValue("200 mm")).toBeInTheDocument();
    expect(screen.getByDisplayValue("350 mm")).toBeInTheDocument();
    expect(screen.getByDisplayValue("2100 MHz")).toBeInTheDocument();
    expect(screen.getByDisplayValue("2700 MHz")).toBeInTheDocument();
    expect(screen.getAllByDisplayValue("550")).toHaveLength(2);
    expect(screen.getAllByDisplayValue("850")).toHaveLength(2);
  });
});

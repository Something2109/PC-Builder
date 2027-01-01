import { Products } from "@pc-builder/shared/part";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import PSUFilter from "./PSU";

const get = vi.hoisted(() => vi.fn());

vi.mock("@/lib/axios", () => ({ default: { get } }));

function show(context = new URLSearchParams()) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <PSUFilter product={Products.PSU} context={context} />
    </QueryClientProvider>
  );
}

beforeEach(() => {
  get.mockReset();
});

describe("PSU filter", () => {
  it("lists toggles for every PSU filter attribute", () => {
    show();

    expect(screen.getByRole("button", { name: "Add Form Factor Filter" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Wattage Filter" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Efficiency Filter" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Modular Filter" })).toBeInTheDocument();
  });

  it("loads the PSU selectors and renders wattage range bounds", async () => {
    get.mockImplementation(async (url: string) => {
      if (url.endsWith("/form_factor")) return { data: { form_factor: ["ATX PS/2"] } };
      if (url.endsWith("/efficiency")) return { data: { efficiency: ["80+ Gold"] } };
      if (url.endsWith("/modular")) return { data: { modular: ["Full"] } };
      if (url.endsWith("/wattage")) return { data: { wattage: [550, 1200] } };
      return { data: {} };
    });
    show(new URLSearchParams({ wattage: "550" }));

    expect(await screen.findAllByDisplayValue("550")).toHaveLength(2);
    expect(screen.getAllByDisplayValue("1200")).toHaveLength(2);

    await userEvent.click(screen.getByRole("button", { name: "Add Form Factor Filter" }));
    expect(
      await screen.findByRole("button", { name: "Select PSU Form Factor" })
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Add Efficiency Filter" }));
    expect(
      await screen.findByRole("button", { name: "Select Efficiency Rating" })
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Add Modular Filter" }));
    expect(await screen.findByRole("button", { name: "Select Modularity" })).toBeInTheDocument();
  });
});

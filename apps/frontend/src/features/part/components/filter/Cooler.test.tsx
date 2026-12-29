import { Products } from "@pc-builder/shared/part";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import CoolerFilter from "./Cooler";

const get = vi.hoisted(() => vi.fn());

vi.mock("@/lib/axios", () => ({ default: { get } }));

function show(context = new URLSearchParams()) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <CoolerFilter product={Products.COOLER} context={context} />
    </QueryClientProvider>
  );
}

beforeEach(() => {
  get.mockReset();
});

describe("Cooler filter", () => {
  it("lists toggles for socket and CPU plate", () => {
    show();

    expect(screen.getByRole("button", { name: "Add Socket Filter" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add CPU Plate Filter" })).toBeInTheDocument();
  });

  it("loads the socket and plate material selectors when opened", async () => {
    get.mockImplementation(async (url: string) => {
      if (url.endsWith("/socket")) return { data: { socket: ["AM5"] } };
      if (url.endsWith("/cpu_plate")) return { data: { cpu_plate: ["Copper"] } };
      return { data: {} };
    });
    show();

    await userEvent.click(screen.getByRole("button", { name: "Add Socket Filter" }));
    expect(await screen.findByRole("button", { name: "Select Socket" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Add CPU Plate Filter" }));
    expect(
      await screen.findByRole("button", { name: "Select Plate Material" })
    ).toBeInTheDocument();
  });
});

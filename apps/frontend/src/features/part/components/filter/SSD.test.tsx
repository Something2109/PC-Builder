import { Products } from "@pc-builder/shared/part";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import SSDFilter from "./SSD";

const get = vi.hoisted(() => vi.fn());

vi.mock("@/lib/axios", () => ({ default: { get } }));

function show(context = new URLSearchParams()) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <SSDFilter product={Products.SSD} context={context} />
    </QueryClientProvider>
  );
}

beforeEach(() => {
  get.mockReset();
});

describe("SSD filter", () => {
  it("lists toggles for every SSD filter attribute", () => {
    show();

    expect(screen.getByRole("button", { name: "Add Memory Type Filter" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Form Factor Filter" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Capacity Filter" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Interface Filter" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Read Speed Filter" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Write Speed Filter" })).toBeInTheDocument();
  });

  it("loads selectors and renders capacity in GB and speeds in MB/s", async () => {
    get.mockImplementation(async (url: string) => {
      if (url.endsWith("/memory_type")) return { data: { memory_type: ["TLC"] } };
      if (url.endsWith("/form_factor")) return { data: { form_factor: ["M.2 2280"] } };
      if (url.endsWith("/interface")) return { data: { interface: ["M.2 PCIe"] } };
      if (url.endsWith("/capacity")) return { data: { capacity: [512, 4096] } };
      if (url.endsWith("/read_speed")) return { data: { read_speed: [3000, 7400] } };
      if (url.endsWith("/write_speed")) return { data: { write_speed: [2500, 6800] } };
      return { data: {} };
    });
    show(
      new URLSearchParams([
        ["capacity", "512"],
        ["read_speed", "3000"],
        ["write_speed", "2500"],
      ])
    );

    expect(await screen.findByDisplayValue("512 GB")).toBeInTheDocument();
    expect(screen.getByDisplayValue("4096 GB")).toBeInTheDocument();
    expect(screen.getByDisplayValue("3000 MB/s")).toBeInTheDocument();
    expect(screen.getByDisplayValue("7400 MB/s")).toBeInTheDocument();
    expect(screen.getByDisplayValue("2500 MB/s")).toBeInTheDocument();
    expect(screen.getByDisplayValue("6800 MB/s")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Add Memory Type Filter" }));
    expect(await screen.findByRole("button", { name: "Select Memory Type" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Add Form Factor Filter" }));
    expect(
      await screen.findByRole("button", { name: "Select SSD Form Factor" })
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Add Interface Filter" }));
    expect(await screen.findByRole("button", { name: "Select Interface" })).toBeInTheDocument();
  });
});

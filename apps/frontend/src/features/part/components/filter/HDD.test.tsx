import { Products } from "@pc-builder/shared/part";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import HDDFilter from "./HDD";

const get = vi.hoisted(() => vi.fn());

vi.mock("@/lib/axios", () => ({ default: { get } }));

function show(context = new URLSearchParams()) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <HDDFilter product={Products.HDD} context={context} />
    </QueryClientProvider>
  );
}

beforeEach(() => {
  get.mockReset();
});

describe("HDD filter", () => {
  it("lists toggles for every HDD filter attribute", () => {
    show();

    expect(screen.getByRole("button", { name: "Add Form Factor Filter" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Capacity Filter" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Interface Filter" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Read Speed Filter" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Write Speed Filter" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Rotational Speed Filter" })).toBeInTheDocument();
  });

  it("loads form factor and interface selectors when opened", async () => {
    get.mockImplementation(async (url: string) => {
      if (url.endsWith("/form_factor")) return { data: { form_factor: ["3.5"] } };
      if (url.endsWith("/interface")) return { data: { interface: ["SATA"] } };
      return { data: {} };
    });
    show();

    await userEvent.click(screen.getByRole("button", { name: "Add Form Factor Filter" }));
    expect(
      await screen.findByRole("button", { name: "Select HDD Form Factor" })
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Add Interface Filter" }));
    expect(await screen.findByRole("button", { name: "Select Interface" })).toBeInTheDocument();
  });

  it("renders capacity in GB, speeds in MB/s, and rotational speed bounds", async () => {
    get.mockImplementation(async (url: string) => {
      if (url.endsWith("/capacity")) return { data: { capacity: [1000, 8000] } };
      if (url.endsWith("/read_speed")) return { data: { read_speed: [150, 260] } };
      if (url.endsWith("/rotational_speed")) return { data: { rotational_speed: [5400, 7200] } };
      return { data: {} };
    });
    show(
      new URLSearchParams([
        ["capacity", "1000"],
        ["read_speed", "150"],
        ["rotational_speed", "5400"],
      ])
    );

    expect(await screen.findByDisplayValue("1000 GB")).toBeInTheDocument();
    expect(screen.getByDisplayValue("8000 GB")).toBeInTheDocument();
    expect(screen.getByDisplayValue("150 MB/s")).toBeInTheDocument();
    expect(screen.getByDisplayValue("260 MB/s")).toBeInTheDocument();
    expect(screen.getAllByDisplayValue("5400")).toHaveLength(2);
    expect(screen.getAllByDisplayValue("7200")).toHaveLength(2);
  });
});

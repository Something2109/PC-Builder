import { Products } from "@pc-builder/shared/part";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import MainboardFilter from "./Mainboard";

const get = vi.hoisted(() => vi.fn());

vi.mock("@/lib/axios", () => ({ default: { get } }));

function show(context = new URLSearchParams()) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <MainboardFilter product={Products.MAIN} context={context} />
    </QueryClientProvider>
  );
}

beforeEach(() => {
  get.mockReset();
});

describe("Mainboard filter", () => {
  it("lists toggles for every mainboard filter attribute", () => {
    show();

    expect(screen.getByRole("button", { name: "Add Socket Filter" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Form Factor Filter" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add RAM Form Factor Filter" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add RAM Interface Filter" })).toBeInTheDocument();
  });

  it("loads the mainboard selectors when opened", async () => {
    get.mockImplementation(async (url: string) => {
      if (url.endsWith("/socket")) return { data: { socket: ["AM5"] } };
      if (url.endsWith("/form_factor")) return { data: { form_factor: ["ATX"] } };
      if (url.endsWith("/ram_form_factor")) return { data: { ram_form_factor: ["DIMM"] } };
      if (url.endsWith("/ram_interface")) return { data: { ram_interface: ["DDR5"] } };
      return { data: {} };
    });
    show();

    await userEvent.click(screen.getByRole("button", { name: "Add Socket Filter" }));
    expect(await screen.findByRole("button", { name: "Select Socket" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Add Form Factor Filter" }));
    expect(
      await screen.findByRole("button", { name: "Select Mainboard Form Factor" })
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Add RAM Form Factor Filter" }));
    expect(
      await screen.findByRole("button", { name: "Select RAM Form Factor" })
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Add RAM Interface Filter" }));
    expect(await screen.findByRole("button", { name: "Select RAM Interface" })).toBeInTheDocument();
  });
});

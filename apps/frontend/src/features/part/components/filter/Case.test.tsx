import { Products } from "@pc-builder/shared/part";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import CaseFilter from "./Case";

const get = vi.hoisted(() => vi.fn());

vi.mock("@/lib/axios", () => ({ default: { get } }));

function show(context = new URLSearchParams()) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <CaseFilter product={Products.CASE} context={context} />
    </QueryClientProvider>
  );
}

beforeEach(() => {
  get.mockReset();
});

describe("Case filter", () => {
  it("lists toggles for all case filter attributes", () => {
    show();

    expect(screen.getByRole("button", { name: "Add Form Factor Filter" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Add Mainboard Support Filter" })
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Radiator Support Filter" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add PSU Support Filter" })).toBeInTheDocument();
  });

  it("loads the case form factor and support selectors when opened", async () => {
    get.mockImplementation(async (url: string) => {
      if (url.endsWith("/form_factor")) return { data: { form_factor: ["Mid-Tower"] } };
      if (url.endsWith("/mainboard_support")) return { data: { mainboard_support: ["ATX"] } };
      if (url.endsWith("/radiator_support")) return { data: { radiator_support: ["360"] } };
      if (url.endsWith("/psu_support")) return { data: { psu_support: ["ATX PS/2"] } };
      return { data: {} };
    });
    show();

    await userEvent.click(screen.getByRole("button", { name: "Add Form Factor Filter" }));
    expect(
      await screen.findByRole("button", { name: "Select Case Form Factor" })
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Add Mainboard Support Filter" }));
    expect(
      await screen.findByRole("button", { name: "Select Motherboard Support" })
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Add Radiator Support Filter" }));
    expect(
      await screen.findByRole("button", { name: "Select Radiator Support" })
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Add PSU Support Filter" }));
    expect(await screen.findByRole("button", { name: "Select PSU Support" })).toBeInTheDocument();
  });
});

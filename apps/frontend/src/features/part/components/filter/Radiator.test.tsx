import { Products } from "@pc-builder/shared/part";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import RadiatorFilter from "./Radiator";

const get = vi.hoisted(() => vi.fn());

vi.mock("@/lib/axios", () => ({ default: { get } }));

function show(context = new URLSearchParams()) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <RadiatorFilter product={Products.RADIATOR} context={context} />
    </QueryClientProvider>
  );
}

beforeEach(() => {
  get.mockReset();
});

describe("Radiator filter", () => {
  it("lists toggles for form factor and material", () => {
    show();

    expect(screen.getByRole("button", { name: "Add Form Factor Filter" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Material Filter" })).toBeInTheDocument();
  });

  it("loads radiator form factor and material selectors when opened", async () => {
    get.mockImplementation(async (url: string) => {
      if (url.endsWith("/form_factor")) return { data: { form_factor: ["360"] } };
      if (url.endsWith("/material")) return { data: { material: ["Copper"] } };
      return { data: {} };
    });
    show();

    await userEvent.click(screen.getByRole("button", { name: "Add Form Factor Filter" }));
    expect(
      await screen.findByRole("button", { name: "Select Radiator Form Factor" })
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Add Material Filter" }));
    expect(await screen.findByRole("button", { name: "Select Material" })).toBeInTheDocument();
  });
});

import { Products } from "@pc-builder/shared/part";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import FanFilter from "./Fan";

const get = vi.hoisted(() => vi.fn());

vi.mock("@/lib/axios", () => ({ default: { get } }));

function show(context = new URLSearchParams()) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <FanFilter product={Products.FAN} context={context} />
    </QueryClientProvider>
  );
}

beforeEach(() => {
  get.mockReset();
});

describe("Fan filter", () => {
  it("lists toggles for form factor and bearing", () => {
    show();

    expect(screen.getByRole("button", { name: "Add Form Factor Filter" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Bearing Filter" })).toBeInTheDocument();
  });

  it("loads the fan form factor and bearing selectors when opened", async () => {
    get.mockImplementation(async (url: string) => {
      if (url.endsWith("/form_factor")) return { data: { form_factor: ["120", "140"] } };
      if (url.endsWith("/bearing")) return { data: { bearing: ["Fluid Dynamic"] } };
      return { data: {} };
    });
    show();

    await userEvent.click(screen.getByRole("button", { name: "Add Form Factor Filter" }));
    expect(
      await screen.findByRole("button", { name: "Select Fan Form Factor" })
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Add Bearing Filter" }));
    expect(await screen.findByRole("button", { name: "Select Bearing Type" })).toBeInTheDocument();
  });
});

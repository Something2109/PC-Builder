import { Products } from "@pc-builder/shared/part";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import PumpFilter from "./Pump";

const get = vi.hoisted(() => vi.fn());

vi.mock("@/lib/axios", () => ({ default: { get } }));

function show(context = new URLSearchParams()) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <PumpFilter product={Products.PUMP} context={context} />
    </QueryClientProvider>
  );
}

beforeEach(() => {
  get.mockReset();
});

describe("Pump filter", () => {
  it("lists toggles for every pump filter attribute", () => {
    show();

    expect(screen.getByRole("button", { name: "Add Form Factor Filter" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Flow Rate Filter" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Power Connector Filter" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Add Control Connector Filter" })
    ).toBeInTheDocument();
  });

  it("loads selectors and renders flow rate range bounds", async () => {
    get.mockImplementation(async (url: string) => {
      if (url.endsWith("/form_factor")) return { data: { form_factor: ["D5"] } };
      if (url.endsWith("/flow_rate")) return { data: { flow_rate: [2.5, 12.5] } };
      if (url.endsWith("/power_connector")) return { data: { power_connector: ["SATA"] } };
      if (url.endsWith("/control_connector")) return { data: { control_connector: ["4 pin"] } };
      return { data: {} };
    });
    show(new URLSearchParams({ flow_rate: "2.5" }));

    expect(await screen.findAllByDisplayValue("2.5")).toHaveLength(2);
    expect(screen.getAllByDisplayValue("12.5")).toHaveLength(2);

    await userEvent.click(screen.getByRole("button", { name: "Add Form Factor Filter" }));
    expect(
      await screen.findByRole("button", { name: "Select Pump Form Factor" })
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Add Power Connector Filter" }));
    expect(
      await screen.findByRole("button", { name: "Select Power Connector" })
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Add Control Connector Filter" }));
    expect(
      await screen.findByRole("button", { name: "Select Control Connector" })
    ).toBeInTheDocument();
  });
});

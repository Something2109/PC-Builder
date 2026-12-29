import { Products } from "@pc-builder/shared/part";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { FilterBar } from "./FilterBar";

const push = vi.hoisted(() => vi.fn());
const get = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/lib/axios", () => ({ default: { get } }));

function show(
  props: Partial<React.ComponentProps<typeof FilterBar>> & {
    part?: Products;
    context?: URLSearchParams;
  } = {}
) {
  const { part = Products.CPU, context = new URLSearchParams(), ...rest } = props;
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <FilterBar part={part} context={context} {...rest} />
    </QueryClientProvider>
  );
}

beforeEach(() => {
  push.mockReset();
  get.mockReset();
});

describe("FilterBar", () => {
  it("renders search, price bounds, common filters, and lazy product filters", async () => {
    show({
      part: Products.CPU,
      context: new URLSearchParams({ q: "Ryzen", price_min: "1000000", price_max: "9000000" }),
    });

    expect(screen.getByPlaceholderText("Search parts...")).toHaveDisplayValue("Ryzen");
    expect(screen.getByLabelText("Lowest price")).toHaveValue(1000000);
    expect(screen.getByLabelText("Highest price")).toHaveValue(9000000);
    expect(screen.getByRole("button", { name: "Add Brand Filter" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Series Filter" })).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "Add Socket Filter" })).toBeInTheDocument();
  });

  it("navigates with non-empty values and keeps the sort order on submit", async () => {
    show({
      part: Products.RAM,
      context: new URLSearchParams({ sort_key: "price", sort_order: "asc" }),
    });

    await screen.findByRole("button", { name: "Add Capacity Filter" });
    await userEvent.type(screen.getByPlaceholderText("Search parts..."), "DDR5");
    await userEvent.type(screen.getByLabelText("Lowest price"), "500000");
    await userEvent.click(screen.getByRole("button", { name: "Filter" }));

    await waitFor(() =>
      expect(push).toHaveBeenCalledWith(
        `/part/${Products.RAM}?sort_key=price&sort_order=asc&q=DDR5&price_min=500000`
      )
    );
  });

  it("resets to the unfiltered list when Reset is clicked", async () => {
    show({ part: Products.SSD, context: new URLSearchParams({ q: "NVMe" }) });
    await screen.findByRole("button", { name: "Add Capacity Filter" });

    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(push).toHaveBeenCalledWith(`/part/${Products.SSD}`);
  });

  it("calls onClear instead of navigating when Reset is clicked", async () => {
    const onClear = vi.fn();
    show({ part: Products.SSD, context: new URLSearchParams({ q: "NVMe" }), onClear });
    await screen.findByRole("button", { name: "Add Capacity Filter" });

    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(onClear).toHaveBeenCalledOnce();
    expect(push).not.toHaveBeenCalled();
  });

  it("renders nothing for an unknown product", () => {
    const { container } = show({ part: "unknown" as Products });
    expect(container).toBeEmptyDOMElement();
  });
});

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import BrandSelect from "./BrandSelect";

const get = vi.hoisted(() => vi.fn());

vi.mock("@/lib/axios", () => ({ default: { get } }));

function show(props: React.ComponentProps<typeof BrandSelect> = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <BrandSelect {...props} />
    </QueryClientProvider>
  );
}

beforeEach(() => {
  get.mockReset();
});

describe("BrandSelect", () => {
  it("loads brands from the API and displays logos or initial badges", async () => {
    get.mockResolvedValue({
      data: [
        { id: 1, name: "Intel", logo_url: "https://example.com/intel.png" },
        { id: 2, name: "AMD", logo_url: null },
      ],
    });
    show();

    const input = screen.getByRole("combobox", { name: "Brand" });
    await userEvent.click(input);

    expect(await screen.findByRole("option", { name: /Intel/ })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Intel" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: /A\s*AMD/ })).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith("/brand", { params: { limit: 250 } });
  });

  it("lets the user pick an existing brand or enter a custom brand name", async () => {
    get.mockResolvedValue({
      data: [{ id: 1, name: "Intel", logo_url: null }],
    });
    const onChange = vi.fn();
    show({ onChange });

    const input = screen.getByRole("combobox", { name: "Brand" });
    await userEvent.click(input);
    await userEvent.click(await screen.findByRole("option", { name: /Intel/ }));

    expect(input).toHaveValue("Intel");
    expect(onChange).toHaveBeenLastCalledWith("Intel");

    await userEvent.clear(input);
    await userEvent.type(input, "Acme");
    await userEvent.click(screen.getByRole("option", { name: '+ Add: "Acme"' }));

    expect(input).toHaveValue("Acme");
    expect(onChange).toHaveBeenLastCalledWith("Acme");
  });

  it("starts with the defaultValue and can be cleared", async () => {
    get.mockResolvedValue({ data: [] });
    const onChange = vi.fn();
    show({ defaultValue: "Corsair", onChange });

    const input = screen.getByRole("combobox", { name: "Brand" });
    expect(input).toHaveValue("Corsair");

    await userEvent.click(screen.getByRole("button", { name: "Clear selection" }));
    expect(input).toHaveValue("");
    expect(onChange).toHaveBeenLastCalledWith("");
  });
});

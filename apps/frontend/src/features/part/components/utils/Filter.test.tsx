import { Products } from "@pc-builder/shared/part";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { GenericFilterBar } from "./Filter";

const get = vi.hoisted(() => vi.fn());

vi.mock("@/lib/axios", () => ({ default: { get } }));

const SocketFilterBar = GenericFilterBar<{ socket: string[] }>(
  {
    socket: ({ id, name, placeholder, defaultValue }) => (
      <input id={id} name={name} placeholder={placeholder} defaultValue={defaultValue?.join(",")} />
    ),
  },
  { socket: "Socket" }
);

function renderFilter(context: URLSearchParams) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <SocketFilterBar product={Products.CPU} context={context} />
    </QueryClientProvider>
  );
}

beforeEach(() => {
  get.mockReset();
});

describe("GenericFilterBar", () => {
  it("loads filter options on toggle and lets the user remove the filter", async () => {
    const user = userEvent.setup();
    get.mockResolvedValue({ data: { socket: ["AM5", "LGA1700"] } });

    renderFilter(new URLSearchParams());

    expect(get).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Add Socket Filter" }));

    const input = await screen.findByPlaceholderText("Socket");
    expect(input).toHaveValue("AM5,LGA1700");
    expect(get).toHaveBeenCalledWith("/part/filter/cpu/socket", {
      params: expect.any(URLSearchParams),
    });

    await user.click(screen.getByRole("button", { name: "Remove Filter" }));
    expect(screen.getByRole("button", { name: "Add Socket Filter" })).toBeInTheDocument();
  });

  it("opens automatically when the filter key is present in context", async () => {
    get.mockResolvedValue({ data: { socket: ["AM5"] } });

    renderFilter(new URLSearchParams("socket=AM5"));

    expect(screen.getByText("Loading")).toBeInTheDocument();
    expect(await screen.findByPlaceholderText("Socket")).toHaveValue("AM5");
  });

  it("falls back to an empty value when fetching filter options fails", async () => {
    get.mockRejectedValue(new Error("network error"));

    renderFilter(new URLSearchParams("socket=AM5"));

    expect(await screen.findByPlaceholderText("Socket")).toHaveValue("");
  });
});

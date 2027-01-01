import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import SeriesSelect from "./SeriesSelect";

const get = vi.hoisted(() => vi.fn());

vi.mock("@/lib/axios", () => ({ default: { get } }));

function renderWithQuery(ui: ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return {
    client,
    ...render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>),
  };
}

beforeEach(() => {
  get.mockReset();
});

describe("SeriesSelect", () => {
  it("asks the user to select a brand first when none is provided", async () => {
    const user = userEvent.setup();
    get.mockResolvedValue({ data: [] });

    renderWithQuery(<SeriesSelect />);

    const input = screen.getByLabelText("Series");
    expect(input).toHaveAttribute("placeholder", "Select brand first...");

    await user.click(input);
    expect(screen.getByRole("status")).toHaveTextContent("Select a brand first to see options.");
  });

  it("resolves the brand name case-insensitively, fetches its series, and lets the user choose one", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    get.mockImplementation((url: string) => {
      if (url === "/brand") return Promise.resolve({ data: [{ id: 10, name: "Intel" }] });
      if (url === "/series")
        return Promise.resolve({
          data: [
            { id: 1, name: "Core i5", brandId: 10 },
            { id: 2, name: "Core i9", brandId: 10 },
          ],
        });
      return Promise.resolve({ data: [] });
    });

    renderWithQuery(<SeriesSelect brand="  intel " onChange={onChange} />);

    const input = screen.getByLabelText("Series");
    await user.click(input);

    expect(await screen.findByRole("option", { name: "Core i9" })).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith("/brand", { params: { limit: 250 } });
    expect(get).toHaveBeenCalledWith("/series", { params: { brandId: 10, limit: 250 } });

    await user.click(screen.getByRole("option", { name: "Core i9" }));
    expect(onChange).toHaveBeenCalledWith("Core i9");
    expect(input).toHaveValue("Core i9");
  });

  it("shows an empty message when the brand has no series and allows typing a custom value", async () => {
    const user = userEvent.setup();

    get.mockImplementation((url: string) => {
      if (url === "/brand") return Promise.resolve({ data: [{ id: 5, name: "Noctua" }] });
      return Promise.resolve({ data: [] });
    });

    renderWithQuery(<SeriesSelect brand="Noctua" />);

    const input = screen.getByLabelText("Series");
    await user.click(input);

    expect(
      await screen.findByText("No series found for this brand. Type to add a custom one.")
    ).toBeInTheDocument();

    await user.type(input, "NH-D15");
    expect(screen.getByRole("option", { name: '+ Add: "NH-D15"' })).toBeInTheDocument();
  });

  it("resets the series value when the brand changes", () => {
    get.mockResolvedValue({ data: [] });

    const { rerender, client } = renderWithQuery(
      <SeriesSelect brand="Intel" defaultValue="Core i9" />
    );
    expect(screen.getByLabelText("Series")).toHaveValue("Core i9");

    rerender(
      <QueryClientProvider client={client}>
        <SeriesSelect brand="AMD" defaultValue="Core i9" />
      </QueryClientProvider>
    );
    expect(screen.getByLabelText("Series")).toHaveValue("");
  });
});

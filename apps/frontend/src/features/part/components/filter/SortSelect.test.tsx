import { Products } from "@pc-builder/shared/part";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { LinkSortSelect, SortSelect } from "./SortSelect";

const push = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

beforeEach(() => {
  push.mockReset();
});

describe("SortSelect", () => {
  it("shows date options only for products with launch dates", () => {
    const { rerender } = render(
      <SortSelect part={Products.CPU} params={new URLSearchParams()} onChange={() => {}} />
    );

    expect(screen.getByRole("option", { name: "Newest first" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Oldest first" })).toBeInTheDocument();

    rerender(<SortSelect part={Products.RAM} params={new URLSearchParams()} onChange={() => {}} />);

    expect(screen.queryByRole("option", { name: "Newest first" })).not.toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "Oldest first" })).not.toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Name (A–Z)" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Price (low to high)" })).toBeInTheDocument();
  });

  it("falls back to name ascending when the current sort is not supported", () => {
    render(
      <SortSelect
        part={Products.RAM}
        params={new URLSearchParams({ sort_key: "launch_date", sort_order: "desc" })}
        onChange={() => {}}
      />
    );

    expect(screen.getByRole("combobox", { name: "Sort by" })).toHaveValue("name:asc");
  });

  it("keeps other parameters and drops page when changing sort", async () => {
    const onChange = vi.fn();
    render(
      <SortSelect
        part={Products.CPU}
        params={new URLSearchParams({ q: "Ryzen", page: "3", sort_key: "name" })}
        onChange={onChange}
      />
    );

    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Sort by" }), "price:desc");

    expect(onChange).toHaveBeenCalledOnce();
    const next = onChange.mock.calls[0][0] as URLSearchParams;
    expect(next.get("q")).toBe("Ryzen");
    expect(next.get("sort_key")).toBe("price");
    expect(next.get("sort_order")).toBe("desc");
    expect(next.has("page")).toBe(false);
  });
});

describe("LinkSortSelect", () => {
  it("navigates to the updated URL when the user picks an order", async () => {
    render(<LinkSortSelect part={Products.GPU} query="q=RTX&page=2" />);

    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: "Sort by" }),
      "launch_date:desc"
    );

    expect(push).toHaveBeenCalledWith(
      `/part/${Products.GPU}?q=RTX&sort_key=launch_date&sort_order=desc`
    );
  });
});

import { Products } from "@pc-builder/shared/part";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import axiosInstance from "@/lib/axios";

import ScrollSelect from "./ScrollSelect";

vi.mock("@/lib/axios", () => ({ default: { get: vi.fn() } }));

const names = (page: number, count: number) =>
  Array.from({ length: count }, (_, i) => `P${page}-${i + 1}`);

beforeEach(() => {
  vi.mocked(axiosInstance.get)
    .mockReset()
    .mockImplementation(async (_url, config) => {
      const page = Number((config!.params as URLSearchParams).get("page"));
      return { data: { socket: names(page, page === 1 ? 20 : 3) } };
    });
});

function draw(query = "") {
  const { container } = render(
    <QueryClientProvider client={new QueryClient()}>
      <form>
        <ScrollSelect
          name="socket"
          attribute="socket"
          product={Products.CPU}
          context={new URLSearchParams(query)}
          placeholder="selectSocket"
        />
        <button>after</button>
      </form>
    </QueryClientProvider>
  );
  const chosen = () => new FormData(container.querySelector("form")!).getAll("socket");
  return { button: screen.getByRole("button", { name: /^Select Socket/ }), chosen };
}

const active = () => {
  const id = screen.getByRole("combobox").getAttribute("aria-activedescendant");
  return id ? document.getElementById(id)?.textContent : null;
};

it("fetches nothing before it is opened", async () => {
  const { button } = draw();
  expect(button).toHaveAttribute("aria-expanded", "false");
  expect(axiosInstance.get).not.toHaveBeenCalled();
});

describe("the names of the chosen brands", () => {
  const drawBrands = (options: { id: number; name: string }[]) =>
    render(
      <QueryClientProvider client={new QueryClient()}>
        <ScrollSelect
          name="brand"
          attribute="brand"
          product={Products.CPU}
          context={new URLSearchParams("brand=5")}
          defaultValue={options}
          placeholder="selectBrand"
        />
      </QueryClientProvider>
    );

  it("come from the options, without another request", async () => {
    drawBrands([{ id: 5, name: "Intel" }]);
    expect(screen.getByRole("button", { name: "Select Brand: Intel" })).toBeInTheDocument();
    expect(axiosInstance.get).not.toHaveBeenCalled();
  });

  it("are asked for only when the options do not have them", async () => {
    vi.mocked(axiosInstance.get).mockResolvedValue({ data: { id: 5, name: "Intel" } });
    drawBrands([{ id: 1, name: "AMD" }]);
    expect(await screen.findByRole("button", { name: "Select Brand: Intel" })).toBeInTheDocument();
    expect(vi.mocked(axiosInstance.get).mock.calls.map(([url]) => url)).toEqual(["/brand/5"]);
  });
});

it("opens on a search box with the list of the options", async () => {
  const { button } = draw("socket=P1-2");
  expect(button).toHaveAccessibleName("Select Socket: P1-2");
  await userEvent.click(button);
  expect(button).toHaveAttribute("aria-expanded", "true");

  const search = screen.getByRole("combobox", { name: "Select Socket" });
  expect(search).toHaveFocus();
  expect(await screen.findAllByRole("option")).toHaveLength(20);
  const list = screen.getByRole("listbox", { name: "Select Socket" });
  expect(list).toHaveAttribute("aria-multiselectable", "true");
  expect(search).toHaveAttribute("aria-controls", list.id);
  expect(screen.getByRole("option", { selected: true })).toHaveTextContent("P1-2");
});

it("chooses and removes with the keyboard", async () => {
  const { chosen } = draw();
  await userEvent.tab();
  await userEvent.keyboard("{Enter}");
  await screen.findAllByRole("option");
  await userEvent.keyboard("{ArrowDown}{Enter}{ArrowDown}{Enter}");
  expect(chosen()).toEqual(["P1-1", "P1-2"]);
  expect(active()).toBe("P1-2");
  await userEvent.keyboard("{ArrowUp}{Enter}");
  expect(chosen()).toEqual(["P1-2"]);
});

it("chooses with a click, which keeps the focus in the search", async () => {
  const { button, chosen } = draw();
  await userEvent.click(button);
  await userEvent.click(await screen.findByRole("option", { name: "P1-3" }));
  expect(chosen()).toEqual(["P1-3"]);
  expect(screen.getByRole("combobox")).toHaveFocus();
});

it("reads the next page when the keyboard comes to the end", async () => {
  const { button } = draw();
  await userEvent.click(button);
  await screen.findAllByRole("option");
  await userEvent.keyboard("{End}");
  expect(active()).toBe("P1-20");
  await waitFor(() => expect(screen.getAllByRole("option")).toHaveLength(23));
  await userEvent.keyboard("{ArrowDown}");
  expect(active()).toBe("P2-1");
});

it("goes back to the button with Escape, and on from it with Tab", async () => {
  const { button } = draw();
  await userEvent.click(button);
  await screen.findAllByRole("option");
  await userEvent.keyboard("{Escape}");
  expect(screen.queryByRole("listbox")).toBeNull();
  expect(button).toHaveFocus();

  await userEvent.keyboard("{Enter}");
  await screen.findAllByRole("option");
  await userEvent.tab();
  expect(screen.queryByRole("listbox")).toBeNull();
  expect(screen.getByRole("button", { name: "after" })).toHaveFocus();
});

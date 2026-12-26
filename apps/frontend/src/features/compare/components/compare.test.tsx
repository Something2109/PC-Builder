import Part, { Products } from "@pc-builder/shared/part";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ComparisonGroup } from "../utils/comparison";
import AddPartLink from "./AddPartLink";
import CompareBar from "./CompareBar";
import CompareButton from "./CompareButton";
import CompareTable from "./CompareTable";
import CompareView from "./CompareView";

const get = vi.hoisted(() => vi.fn());

vi.mock("@/lib/axios", () => ({ default: { get } }));

const KEY = "pc-builder:compare";

const cpus = ["a", "b", "c", "d", "e"].map((id) => ({
  ...{ id, name: `CPU ${id}`, slug: `cpu-${id}`, part: Products.CPU, brand: null, image_url: null },
})) as unknown as Part.Summary[];

function show(children: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}>{children}</QueryClientProvider>);
}

/** The ids of the CPUs the browser remembers. */
const stored = () =>
  JSON.parse(localStorage.getItem(KEY) ?? "{}").cpu?.map(({ id }: Part.Summary) => id);

const store = (...parts: Part.Summary[]) =>
  localStorage.setItem(KEY, JSON.stringify({ cpu: parts }));

const box = (id: string) => screen.getByRole("checkbox", { name: `Compare CPU ${id}` });

beforeEach(() => {
  get.mockReset();
  get.mockResolvedValue({ data: {} });
  localStorage.clear();
});

afterEach(() => vi.restoreAllMocks());

describe("choosing the parts", () => {
  const list = (
    <>
      <CompareTable part={Products.CPU} data={cpus} />
      <CompareBar part={Products.CPU} />
    </>
  );

  it("opens the comparison from two parts on", async () => {
    show(list);
    expect(screen.queryByRole("region", { name: "Parts to compare" })).not.toBeInTheDocument();

    await userEvent.click(box("b"));
    expect(screen.getByRole("button", { name: "Compare" })).toBeDisabled();
    // The keyboard goes on from the same checkbox.
    expect(box("b")).toHaveFocus();

    await userEvent.click(box("a"));
    expect(screen.getByRole("link", { name: "Compare" })).toHaveAttribute(
      "href",
      "/compare/cpu?parts=cpu-b,cpu-a"
    );
    expect(stored()).toEqual(["b", "a"]);
  });

  it("takes four parts at most, and removes them from the bar", async () => {
    store(...cpus.slice(0, 4));
    show(list);

    expect(screen.getByText("4 of 4 chosen")).toBeInTheDocument();
    expect(box("e")).toBeDisabled();
    expect(box("a")).toBeEnabled();

    await userEvent.click(screen.getByRole("button", { name: "Remove CPU a from the comparison" }));
    expect(box("a")).not.toBeChecked();
    expect(box("e")).toBeEnabled();

    await userEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(stored()).toEqual([]);
    expect(screen.queryByRole("region", { name: "Parts to compare" })).not.toBeInTheDocument();
  });

  it("keeps the kinds apart, and leaves out what it cannot read", () => {
    localStorage.setItem(KEY, JSON.stringify({ cpu: [cpus[0], null, { id: 3 }], ram: "x" }));
    show(
      <>
        <CompareBar part={Products.CPU} />
        <CompareBar part={Products.RAM} />
      </>
    );

    expect(screen.getAllByRole("region")).toHaveLength(1);
    expect(screen.getByText(/1 of 4 chosen/)).toBeInTheDocument();
  });

  it("works from the page of a part, also when the browser refuses to store", async () => {
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("full");
    });
    show(<CompareButton part={cpus[0]} />);

    await userEvent.click(screen.getByRole("button", { name: "Add to Compare" }));
    expect(screen.getByRole("button", { name: "Remove from Compare" })).toBeInTheDocument();

    setItem.mockRestore();
    await userEvent.click(screen.getByRole("button", { name: "Remove from Compare" }));
    expect(stored()).toEqual([]);
  });

  it("starts again from the parts of a shared comparison", async () => {
    store(cpus[4]);
    show(
      <AddPartLink product={Products.CPU} parts={cpus.slice(0, 2)}>
        Add
      </AddPartLink>
    );

    const link = screen.getByRole("link", { name: "Add" });
    link.addEventListener("click", (event) => event.preventDefault());
    await userEvent.click(link);
    expect(stored()).toEqual(["a", "b"]);
  });
});

describe("CompareView", () => {
  const known = (text: string) => ({ state: "known", text }) as const;
  const missing = { state: "missing", text: "No data" } as const;
  const groups: ComparisonGroup[] = [
    {
      title: "CPU Specs",
      rows: [
        { label: "Socket", status: "same", cells: [known("AM4"), known("AM4")] },
        { label: "Total Cores", status: "different", cells: [known("6"), known("8")] },
        { label: "Family", status: "unknown", cells: [known("Zen"), missing] },
      ],
    },
    {
      title: "Processor Cache",
      rows: [{ label: "L3 Cache", status: "same", cells: [known("32"), known("32")] }],
    },
  ];
  const view = (shown = groups) => (
    <CompareView product={Products.CPU} parts={cpus.slice(0, 2)} groups={shown} />
  );
  const row = (name: RegExp) => screen.queryByRole("row", { name });

  it("marks the differences in words, and shows the prices", async () => {
    const offer = { price: 2000000, retailer: "one", availability: true, name: "A" };
    get.mockResolvedValue({ data: { a: [{ ...offer, link: "https://one.example/a" }] } });
    show(view());

    expect(row(/^Total Cores/)).toHaveTextContent("Differs");
    expect(row(/^Family/)).toHaveTextContent("Not known for all");
    expect(within(row(/^Family/) as HTMLElement).getByText("No data")).toBeInTheDocument();
    expect(row(/^Socket/)).toHaveTextContent(/^SocketAM4AM4$/);

    expect(await screen.findByRole("link", { name: "2.000.000 ₫" })).toBeInTheDocument();
    expect(screen.getByText("No price")).toBeInTheDocument();
  });

  it("only shows the differences when asked, and what may be one", async () => {
    show(view());
    await userEvent.click(screen.getByRole("checkbox", { name: "Only show differences" }));

    expect(row(/^Socket/)).not.toBeInTheDocument();
    expect(row(/^Processor Cache/)).not.toBeInTheDocument();
    expect(row(/^Total Cores/)).toBeInTheDocument();
    expect(row(/^Family/)).toBeInTheDocument();
  });

  it("says when nothing differs", async () => {
    show(view([groups[1]]));
    await userEvent.click(screen.getByRole("checkbox", { name: "Only show differences" }));
    expect(screen.getByText(/is the same\.$/)).toBeInTheDocument();
  });

  it("removes a part from the address and from the chosen ones", async () => {
    store(cpus[0], cpus[1]);
    show(view());

    const link = screen.getByRole("link", { name: "Remove CPU a from the comparison" });
    expect(link).toHaveAttribute("href", "/compare/cpu?parts=cpu-b");
    link.addEventListener("click", (event) => event.preventDefault());
    await userEvent.click(link);
    expect(stored()).toEqual(["b"]);
  });
});

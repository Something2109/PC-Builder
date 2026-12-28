import Part, { Products } from "@pc-builder/shared/part";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { getPart } from "@/features/part/server";

import ComparePage from "./page";

vi.mock("@/lib/axios", () => ({ default: { get: vi.fn().mockResolvedValue({ data: {} }) } }));
vi.mock("next/headers", () => ({
  cookies: async () => new Map(),
  headers: async () => new Headers({ "accept-language": "en-US" }),
}));
vi.mock("@/features/part/server", () => ({ getPart: vi.fn() }));

const cpu = (id: string) => ({ id, name: `CPU ${id}`, code_name: id, slug: `cpu-${id}` });

async function show(parts?: string) {
  const page = await ComparePage({
    params: Promise.resolve({ part: Products.CPU }),
    searchParams: Promise.resolve({ parts }),
  });
  render(<QueryClientProvider client={new QueryClient()}>{page}</QueryClientProvider>);
}

const columns = () => screen.getAllByRole("columnheader").length - 1;

beforeEach(() => {
  vi.mocked(getPart).mockReset();
  vi.mocked(getPart).mockImplementation(async (_, slug) => {
    const id = slug.replace("cpu-", "");
    return /^[a-e]$/.test(id) ? (cpu(id) as Part.Detail) : null;
  });
});

describe("ComparePage", () => {
  it("leaves out the unknown parts, and says so", async () => {
    await show("cpu-a,cpu-b,ram-1");
    expect(columns()).toBe(2);
    expect(screen.getByText(/left out: ram-1$/)).toBeInTheDocument();
  });

  it("asks for one more part", async () => {
    // The same part by its slug and by its id.
    await show("cpu-a,a");
    expect(screen.getByText("One more part is needed")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("explains how to choose the parts", async () => {
    await show();
    expect(screen.getByText("Nothing to compare yet")).toBeInTheDocument();
    expect(getPart).not.toHaveBeenCalled();
  });

  it("compares four parts at most", async () => {
    await show("cpu-a,cpu-b,cpu-c,cpu-d,cpu-e");
    expect(columns()).toBe(4);
    expect(screen.getByText("Only the first 4 parts are compared.")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "+ Add another" })).not.toBeInTheDocument();
  });
});

import Part, { Information, Infos, Mapping, Products } from "@pc-builder/shared/part";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import PartEditDashboard from "./PartEditDashboard";

const get = vi.hoisted(() => vi.fn());
const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }));

vi.mock("@/lib/axios", () => ({ default: { get, post: vi.fn(), request: vi.fn() } }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

function buildRamPart(overrides: Partial<Part.Detail> = {}): Part.Detail {
  const infos = Object.fromEntries(
    Object.values(Infos).map((info) => [
      info,
      Information.DTO[info] instanceof z.ZodArray ? [] : null,
    ])
  );

  return {
    ...infos,
    id: "ram-1",
    part: Products.RAM,
    name: "Kingston Fury Beast 32GB",
    code_name: "KF560C36",
    slug: "kingston-fury-beast-32gb",
    brand: { id: 1, name: "Kingston", slug: "kingston" },
    series: { id: 2, name: "Fury", slug: "fury" },
    launch_date: null,
    url: "https://kingston.example/fury",
    image_url: "https://kingston.example/fury.png",
    ...overrides,
  } as Part.Detail;
}

function show(defaultValue: Part.Detail) {
  const part = defaultValue.part;
  if (part === null) throw new Error("Part type is required");
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <PartEditDashboard
        part={part}
        id={defaultValue.id}
        defaultValue={defaultValue}
        saveLink={`/api/part/${part}/${defaultValue.id}`}
      />
    </QueryClientProvider>
  );
}

beforeEach(() => {
  get.mockReset();
  get.mockImplementation(async (url: string) => {
    if (url === "/brand") return { data: [{ id: 1, name: "Kingston", logo_url: null }] };
    if (url === "/series") return { data: [{ id: 2, name: "Fury", brandId: 1 }] };
    return { data: [] };
  });
});

describe("PartEditDashboard", () => {
  it("shows the part preview, badge, breadcrumbs, and spec count", () => {
    show(buildRamPart());

    expect(screen.getByRole("heading", { name: "Redesign Part Editor" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Kingston Fury Beast 32GB" })).toBeInTheDocument();
    expect(screen.getByText("ID: ram-1")).toBeInTheDocument();
    expect(screen.getAllByText(Products.RAM)).toHaveLength(2);
    expect(screen.getByRole("img", { name: Products.RAM })).toHaveAttribute(
      "src",
      "https://kingston.example/fury.png"
    );
    expect(
      screen.getByRole("button", {
        name: new RegExp(`Technical Specs\\s*${Mapping.Info[Products.RAM].length}`),
      })
    ).toBeInTheDocument();
  });

  it("switches between general information and technical specs tabs", async () => {
    show(buildRamPart());

    expect(
      screen.getByRole("heading", { name: "Basic Fields & Core Information" })
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /Technical Specs/ }));
    expect(
      screen.getByRole("heading", { name: "Technical Specification Modules" })
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add RAM Specs Specs" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /General Information/ }));
    expect(
      screen.getByRole("heading", { name: "Basic Fields & Core Information" })
    ).toBeInTheDocument();
  });

  it("updates the preview picture when the image URL changes", () => {
    show(buildRamPart());

    fireEvent.change(screen.getByLabelText("Image URL"), {
      target: { value: "https://kingston.example/updated.png" },
    });

    expect(screen.getByRole("img", { name: Products.RAM })).toHaveAttribute(
      "src",
      "https://kingston.example/updated.png"
    );
  });
});

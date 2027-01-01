import Part, { Products } from "@pc-builder/shared/part";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import PartPanel from "./PartPanel";

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({ get: () => undefined })),
  headers: vi.fn(async () => new Headers({ "accept-language": "en" })),
}));

const item: Part.Summary = {
  id: "cpu-1",
  part: Products.CPU,
  name: "Ryzen 7 7800X3D",
  slug: "ryzen-7-7800x3d",
  brand: "AMD",
  series: "Ryzen 7000",
  image_url: "https://example.com/cpu.png",
};

describe("PartPanel", () => {
  it("links to the part detail page and displays its name, category badge, and brand", async () => {
    render(await PartPanel({ item }));

    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", "/part/cpu/ryzen-7-7800x3d");
    expect(screen.getByText("CPU")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Ryzen 7 7800X3D" })).toBeInTheDocument();
    expect(screen.getByText("AMD")).toBeInTheDocument();
    expect(screen.getByText(/Details/)).toBeInTheDocument();
  });
});

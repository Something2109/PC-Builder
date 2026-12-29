import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import Footer from "./Footer";

vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => undefined }),
  headers: async () => new Headers({ "accept-language": "en" }),
}));

describe("Footer", () => {
  it("renders directory links, categories, and the current year", async () => {
    render(await Footer({ topics: [] }));

    expect(screen.getByRole("link", { name: "PC BUILDER" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Parts Directory" })).toHaveAttribute("href", "/part");
    expect(screen.getByRole("link", { name: "Brands" })).toHaveAttribute("href", "/brand");
    expect(screen.getByRole("link", { name: "Shops" })).toHaveAttribute("href", "/shop");
    expect(screen.getByRole("link", { name: "System Builder" })).toHaveAttribute("href", "/build");

    expect(screen.getByRole("link", { name: "CPU" })).toHaveAttribute("href", "/part/cpu");
    expect(screen.getByRole("link", { name: "GPU" })).toHaveAttribute("href", "/part/graphic_card");
    expect(screen.getByRole("link", { name: "Motherboard" })).toHaveAttribute(
      "href",
      "/part/mainboard"
    );
    expect(screen.getByRole("link", { name: "RAM" })).toHaveAttribute("href", "/part/ram");
    expect(screen.getByRole("link", { name: "SSD" })).toHaveAttribute("href", "/part/ssd");
    expect(screen.getByRole("link", { name: "Case" })).toHaveAttribute("href", "/part/case");

    expect(screen.queryByRole("link", { name: "Introduction" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Builder Guide" })).not.toBeInTheDocument();
    expect(screen.getByText(`© ${new Date().getFullYear()} PC Builder.`)).toBeInTheDocument();
  });

  it("shows topic links only for the topics passed in", async () => {
    render(await Footer({ topics: ["introduction", "guide"] }));

    expect(screen.getByRole("link", { name: "Introduction" })).toHaveAttribute(
      "href",
      "/introduction"
    );
    expect(screen.getByRole("link", { name: "Builder Guide" })).toHaveAttribute("href", "/guide");
  });

  it("shows only the matching topic link when one topic is present", async () => {
    render(await Footer({ topics: ["guide"] }));

    expect(screen.queryByRole("link", { name: "Introduction" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Builder Guide" })).toHaveAttribute("href", "/guide");
  });
});

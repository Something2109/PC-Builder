import { Products } from "@pc-builder/shared/part";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CategoryNav } from "./CategoryNav";

const navigation = vi.hoisted(() => ({ pathname: "/part/cpu" }));

vi.mock("next/navigation", () => ({ usePathname: () => navigation.pathname }));

const categories = [
  { part: Products.CPU, title: "CPU" },
  { part: Products.GPU, title: "GPU" },
  { part: Products.MAIN, title: "Mainboard" },
];

beforeEach(() => {
  navigation.pathname = "/part/cpu";
});

describe("CategoryNav", () => {
  it("renders links for each category under the given path", () => {
    render(<CategoryNav path="part" categories={categories} />);

    expect(screen.getByRole("navigation", { name: "Part categories" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "CPU" })).toHaveAttribute("href", "/part/cpu");
    expect(screen.getByRole("link", { name: "GPU" })).toHaveAttribute("href", "/part/gpu");
    expect(screen.getByRole("link", { name: "Mainboard" })).toHaveAttribute(
      "href",
      "/part/mainboard"
    );
  });

  it("marks the active category on exact and nested paths", () => {
    navigation.pathname = "/part/gpu/rtx-4090";
    render(<CategoryNav path="part" categories={categories} />);

    expect(screen.getByRole("link", { name: "GPU" })).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("link", { name: "CPU" })).not.toHaveAttribute("aria-current");
  });

  it("does not mark a category on a partial prefix match", () => {
    navigation.pathname = "/part/gpu-extra";
    render(<CategoryNav path="part" categories={categories} />);

    expect(screen.getByRole("link", { name: "GPU" })).not.toHaveAttribute("aria-current");
  });
});

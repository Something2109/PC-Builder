import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { NoResults } from "./NoResults";

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({ get: () => undefined })),
  headers: vi.fn(async () => new Headers({ "accept-language": "en" })),
}));

// PartList is a nested async server component; jsdom cannot resolve it inside NoResults.
vi.mock("./PartList", () => ({
  default: ({ path }: { path: string }) => <nav aria-label="Part categories">{path}</nav>,
}));

describe("NoResults", () => {
  it("shows the search query, tips, and category links", async () => {
    render(await NoResults({ search: "rtx 9090" }));

    expect(screen.getByRole("heading", { name: "No part matches “rtx 9090”" })).toBeInTheDocument();
    expect(screen.getByText("Check the spelling, or use fewer words.")).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Part categories" })).toHaveTextContent("part");
  });

  it("shows a generic heading when search is empty", async () => {
    render(await NoResults({ search: "" }));

    expect(
      screen.getByRole("heading", { name: "No part matches this search" })
    ).toBeInTheDocument();
  });
});

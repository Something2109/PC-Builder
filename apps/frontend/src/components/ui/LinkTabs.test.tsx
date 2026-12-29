import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { LinkTabs } from "./LinkTabs";

describe("LinkTabs", () => {
  it("renders a labelled navigation list of tab links with counts and marks the current tab", () => {
    render(
      <LinkTabs
        label="Part status"
        tabs={[
          { href: "/all", text: "All", count: 12, current: true },
          { href: "/pending", text: "Pending", count: 3, current: false },
        ]}
      />
    );

    expect(screen.getByRole("navigation", { name: "Part status" })).toBeInTheDocument();

    const all = screen.getByRole("link", { name: "All 12" });
    const pending = screen.getByRole("link", { name: "Pending 3" });

    expect(all).toHaveAttribute("href", "/all");
    expect(all).toHaveAttribute("aria-current", "page");
    expect(pending).toHaveAttribute("href", "/pending");
    expect(pending).not.toHaveAttribute("aria-current");
  });
});

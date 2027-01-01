import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EmptyState } from "./EmptyState";

describe("EmptyState", () => {
  it("renders the default icon, title, and description without a link", () => {
    render(<EmptyState title="No results" description="Try a different filter." />);

    expect(screen.getByText("📖")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "No results" })).toBeInTheDocument();
    expect(screen.getByText("Try a different filter.")).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("shows the action link only when showAction and actionHref are both set", () => {
    const { rerender } = render(
      <EmptyState
        icon="🔍"
        title="Nothing here"
        description="Start browsing."
        actionLabel="Browse parts"
        actionHref="/part"
        showAction={false}
      />
    );

    expect(screen.getByText("🔍")).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();

    rerender(
      <EmptyState
        title="Nothing here"
        description="Start browsing."
        actionLabel="Browse parts"
        actionHref="/part"
        showAction
      />
    );

    expect(screen.getByRole("link", { name: /Browse parts/ })).toHaveAttribute("href", "/part");
  });
});

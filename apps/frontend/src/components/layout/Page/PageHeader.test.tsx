import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PageHeader } from "./PageHeader";

describe("PageHeader", () => {
  it("renders only the title when optional props are omitted", () => {
    render(<PageHeader title="Parts" />);

    expect(screen.getByRole("heading", { level: 1, name: "Parts" })).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("renders description, back link, and actions when provided", () => {
    render(
      <PageHeader
        title="Processors"
        description="Compare CPUs by core count and clock speed."
        back={{ href: "/part", label: "All parts" }}
        actions={<button type="button">Compare</button>}
      />
    );

    expect(screen.getByRole("heading", { level: 1, name: "Processors" })).toBeInTheDocument();
    expect(screen.getByText("Compare CPUs by core count and clock speed.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /All parts/ })).toHaveAttribute("href", "/part");
    expect(screen.getByRole("button", { name: "Compare" })).toBeInTheDocument();
  });
});

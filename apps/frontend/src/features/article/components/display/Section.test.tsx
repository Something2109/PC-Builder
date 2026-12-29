import { ContentName } from "@pc-builder/shared/article";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Section } from "./Section";

describe("Section", () => {
  it("renders the section id, heading with optional prefix, and children", () => {
    const { container, rerender } = render(
      <Section
        content={{ id: "power", type: ContentName.Section, title: "Power Supply", content: [] }}
        prefix="1."
      >
        <p>Pick a reliable PSU.</p>
      </Section>
    );

    expect(container.querySelector("section")).toHaveAttribute("id", "power");
    expect(
      screen.getByRole("heading", { level: 2, name: /1\.\s*Power Supply/ })
    ).toBeInTheDocument();
    expect(screen.getByText("Pick a reliable PSU.")).toBeInTheDocument();

    rerender(
      <Section
        content={{ id: "cooling", type: ContentName.Section, title: "Cooling", content: [] }}
      >
        <p>Air or liquid.</p>
      </Section>
    );

    expect(screen.getByRole("heading", { level: 2, name: "Cooling" })).toBeInTheDocument();
  });
});

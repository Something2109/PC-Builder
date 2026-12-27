import { ContentName } from "@pc-builder/shared/article";
import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { Paragraph } from "./Paragraph";

const draw = (content: string) =>
  render(<Paragraph content={{ id: "a", type: ContentName.Paragraph, content }} />);

it("shows the bold text and the links", () => {
  const { container } = draw("A **bold [guide](/guide)** and [a site](https://example.com).");

  expect(container).toHaveTextContent("A bold guide and a site.");
  expect(screen.getByText(/^bold/).tagName).toBe("STRONG");
  expect(screen.getByRole("link", { name: "guide" })).toHaveAttribute("href", "/guide");
  expect(screen.getByRole("link", { name: "guide" })).not.toHaveAttribute("target");

  const site = screen.getByRole("link", { name: "a site" });
  expect(site).toHaveAttribute("target", "_blank");
  expect(site).toHaveAttribute("rel", "noopener noreferrer");
});

it("never runs what is written", () => {
  const { container } = draw("[a](javascript:alert(1)) <img src=x onerror=alert(1)>");

  expect(container.querySelector("a, img")).toBeNull();
  expect(container).toHaveTextContent("[a](javascript:alert(1)) <img src=x onerror=alert(1)>");
});

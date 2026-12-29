import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Markdown } from "./Markdown";

describe("Markdown", () => {
  it("shifts markdown heading levels below the section h2", () => {
    render(<Markdown id="p1" text={"# One\n\n## Two\n\n### Three\n\n#### Four"} />);

    expect(screen.getByRole("heading", { level: 3, name: "One" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 4, name: "Two" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 5, name: "Three" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 6, name: "Four" })).toBeInTheDocument();
  });

  it("preserves single line breaks and supports GFM tables and task lists", () => {
    const { container } = render(
      <Markdown
        id="p2"
        text={"Line A\nLine B\n\n| Part | Watt |\n| --- | --- |\n| CPU | 65 |\n\n- [x] Installed"}
      />
    );

    expect(container.querySelector("br")).toBeInTheDocument();
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "CPU" })).toBeInTheDocument();
    expect(screen.getByRole("checkbox")).toBeChecked();
  });

  it("opens external links in a new tab, keeps internal links normal, and strips unsafe hrefs", () => {
    render(
      <Markdown
        id="p3"
        text={
          "[External](https://example.com) [Internal](/part/cpu) [Bad](javascript:alert(1)) <script>alert(1)</script>"
        }
      />
    );

    const external = screen.getByRole("link", { name: "External" });
    expect(external).toHaveAttribute("href", "https://example.com");
    expect(external).toHaveAttribute("target", "_blank");
    expect(external).toHaveAttribute("rel", "noopener noreferrer");

    const internal = screen.getByRole("link", { name: "Internal" });
    expect(internal).toHaveAttribute("href", "/part/cpu");
    expect(internal).not.toHaveAttribute("target");

    expect(screen.queryByRole("link", { name: "Bad" })).not.toBeInTheDocument();
    expect(screen.getByText(/Bad/)).toBeInTheDocument();
    expect(document.querySelector("script")).not.toBeInTheDocument();
    expect(screen.getByText(/<script>alert\(1\)<\/script>/)).toBeInTheDocument();
  });

  it("prefixes footnote ids with the block id so separate blocks do not collide", () => {
    const { container } = render(
      <>
        <Markdown id="first" text={"Text[^1]\n\n[^1]: Note one"} />
        <Markdown id="second" text={"Other[^1]\n\n[^1]: Note two"} />
      </>
    );

    const noteHeadings = container.querySelectorAll("h3, h4, h5, h6");
    expect(noteHeadings[0]?.id).toMatch(/^first-/);
    expect(noteHeadings[1]?.id).toMatch(/^second-/);
  });

  it("renders markdown images with alt and title", () => {
    render(<Markdown id="img" text={'![RTX](https://example.com/rtx.png "Graphics card")'} />);

    const img = screen.getByRole("img", { name: "RTX" });
    expect(img).toHaveAttribute("src", "https://example.com/rtx.png");
    expect(img).toHaveAttribute("title", "Graphics card");
  });
});

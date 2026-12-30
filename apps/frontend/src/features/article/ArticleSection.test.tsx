import { ArticleStatus, Summary } from "@pc-builder/shared/article";
import { render, screen } from "@testing-library/react";
import Link from "next/link";
import { describe, expect, it } from "vitest";

import { ArticleSection } from "./ArticleSection";

const article = (overrides: Partial<Summary> = {}): Summary => ({
  id: "a1",
  slug: "choosing-a-cpu",
  title: "Choosing a CPU",
  standfirst: "How to pick the right processor for your build.",
  topic: ["guide"],
  part: ["cpu"],
  tag: [],
  status: ArticleStatus.Published,
  author: "Alice",
  createdAt: new Date("2026-01-10T00:00:00.000Z"),
  publishedAt: new Date("2026-01-12T00:00:00.000Z"),
  views: 42,
  ...overrides,
});

describe("ArticleSection", () => {
  it("renders nothing when there are no articles", () => {
    const { container } = render(<ArticleSection title="Guides" articles={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("renders the section heading, optional action, and links to each article", () => {
    render(
      <ArticleSection
        id="guides"
        title="Guides"
        action={<Link href="/guide">See all</Link>}
        articles={[
          article(),
          article({ id: "a2", slug: "ram-basics", title: "RAM Basics", views: 7 }),
        ]}
      />
    );

    const section = screen.getByRole("region", { name: "Guides" });
    expect(section).toHaveAttribute("id", "guides");
    expect(screen.getByRole("heading", { name: "Guides" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "See all" })).toHaveAttribute("href", "/guide");
    expect(screen.getByRole("link", { name: /Choosing a CPU/ })).toHaveAttribute(
      "href",
      "/article/choosing-a-cpu"
    );
    expect(screen.getByRole("link", { name: /RAM Basics/ })).toHaveAttribute(
      "href",
      "/article/ram-basics"
    );
  });
});

import { Article, ArticleStatus } from "@pc-builder/shared/article";
import { render, screen } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { ArticleComponent } from "./Article";
import { ArticleLink } from "./ArticleLink";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock("@/features/auth", () => ({ Guard: () => null }));

const GRADIENT = "linear-gradient(to right, #8b5cf6, #6366f1)";

const article = (values: Partial<Article> = {}): Article => ({
  id: "67ace10589ccd1654816748e",
  slug: "a-guide",
  title: "A guide",
  standfirst: "Step by step",
  author: "admin",
  topic: ["guide"],
  part: [],
  status: ArticleStatus.Published,
  views: 0,
  content: [],
  createdAt: new Date("2025-02-12T10:00:00Z"),
  publishedAt: new Date("2026-05-20T10:00:00Z"),
  ...values,
});

beforeAll(() => {
  vi.stubGlobal("IntersectionObserver", vi.fn());
});

describe.each([
  ["the page", (values?: Partial<Article>) => <ArticleComponent article={article(values)} />],
  ["the link", (values?: Partial<Article>) => <ArticleLink summary={article(values)} />],
])("%s of an article", (_, draw) => {
  it("draws a preset cover as a color, not as a picture", () => {
    const { container } = render(draw({ cover: GRADIENT }));

    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector<HTMLElement>("[style*=gradient]")).toBeInTheDocument();
  });

  it("draws an uploaded cover as a picture", () => {
    const { container } = render(draw({ cover: "/cdn/a.webp" }));

    expect(container.querySelector("img")).toHaveAttribute("src", "/cdn/a.webp");
  });

  it("gives the day it was published, or made when it is a draft", () => {
    const { rerender } = render(draw());
    expect(screen.getByText(/May 20, 2026/)).toBeInTheDocument();

    rerender(draw({ publishedAt: null }));
    expect(screen.getByText(/Feb(ruary)? 12, 2025/)).toBeInTheDocument();
  });
});

it("does not cut the icon at the edge of the cover", () => {
  render(<ArticleComponent article={article({ icon: "🩺" })} />);

  expect(screen.getByText("🩺").closest(".overflow-hidden")).toBeNull();
});

import { Article, ArticleStatus, ContentName } from "@pc-builder/shared/article";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { I18nProvider } from "@/i18n/client";
import { messagesOf } from "@/i18n/messages";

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
  tag: [],
  status: ArticleStatus.Published,
  views: 0,
  content: [],
  createdAt: new Date("2025-02-12T10:00:00Z"),
  publishedAt: new Date("2026-05-20T10:00:00Z"),
  ...values,
});

const observe = vi.fn();

beforeEach(() => {
  observe.mockClear();
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe = observe;
      disconnect = vi.fn();
    }
  );
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe.each([
  ["the page", (values?: Partial<Article>) => <ArticleComponent article={article(values)} />],
  ["the link", (values?: Partial<Article>) => <ArticleLink summary={article(values)} />],
])("%s of an article", (_, draw) => {
  it("draws a preset cover as a color, not as a picture", () => {
    const { container } = render(draw({ cover: GRADIENT }));

    expect(screen.queryByRole("img")).toBeNull();
    expect(container.querySelector<HTMLElement>("[style*=gradient]")).toBeInTheDocument();
  });

  it("draws an uploaded cover as a picture", () => {
    render(draw({ cover: "/cdn/a.webp" }));

    expect(screen.getByRole("img")).toHaveAttribute("src", "/cdn/a.webp");
  });

  it("gives the day it was published, or made when it is a draft", () => {
    const { rerender } = render(draw());
    expect(screen.getByText(/May 20, 2026/)).toBeInTheDocument();

    rerender(draw({ publishedAt: null }));
    expect(screen.getByText(/Feb(ruary)? 12, 2025/)).toBeInTheDocument();
  });

  it("gives the day it is in Vietnam, also on a server in UTC", () => {
    vi.stubEnv("TZ", "UTC");
    render(draw({ publishedAt: new Date("2026-12-27T18:32:20Z") }));

    expect(screen.getByText(/Dec(ember)? 28, 2026/)).toBeInTheDocument();
  });

  it("names the products, and shows an unknown code as it is", () => {
    render(draw({ part: ["graphic_card", "toString"] }));

    expect(screen.getByText("Graphic Card")).toBeInTheDocument();
    expect(screen.getByText("toString")).toBeInTheDocument();
    expect(screen.queryByText("graphic_card")).toBeNull();
  });

  it("names the products in the language of the reader", () => {
    render(
      <I18nProvider locale="vi" messages={messagesOf("vi")}>
        {draw({ part: ["graphic_card"] })}
      </I18nProvider>
    );

    expect(screen.getByText("Card đồ họa")).toBeInTheDocument();
  });

  it("links tags to the filtered article list without nesting links", () => {
    const { container } = render(draw({ tag: ["airflow", "a%b"] }));

    expect(container.querySelector("a a")).toBeNull();
    expect(screen.getByRole("link", { name: "airflow" })).toHaveAttribute(
      "href",
      "/article?tag=airflow"
    );
    expect(screen.getByRole("link", { name: "a%b" })).toHaveAttribute("href", "/article?tag=a%25b");
  });
});

it("does not cut the icon at the edge of the cover", () => {
  render(<ArticleComponent article={article({ icon: "🩺" })} />);

  expect(screen.getByText("🩺").closest(".overflow-hidden")).toBeNull();
});

describe("the contents of an article", () => {
  const withSections = article({
    content: [
      {
        id: "first",
        type: ContentName.Section,
        title: "First",
        content: [{ id: "nested", type: ContentName.Section, title: "Nested", content: [] }],
      },
    ],
  });

  const getFolded = (container: HTMLElement) => container.querySelector("details")!;

  it("are folded above the body on small screens, and beside it on large ones", () => {
    const { container } = render(<ArticleComponent article={withSections} />);
    const folded = getFolded(container);

    expect(folded).not.toHaveAttribute("open");
    expect(folded).toHaveClass("lg:hidden");
    expect(within(folded).getByText("Table of Contents")).toBeInTheDocument();
    expect(
      folded.compareDocumentPosition(container.querySelector("#first")!) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();

    const lists = screen.getAllByRole("navigation", { hidden: true });
    expect(lists).toHaveLength(2);
    for (const list of lists) {
      const links = within(list).getAllByRole("link", { hidden: true });
      expect(links.map((link) => link.getAttribute("href"))).toEqual(["#first", "#nested"]);
      expect(links[1]).toHaveClass("pl-8");
    }
    expect(lists[1].closest(".hidden")).toHaveClass("lg:block");
  });

  it("have links which are tall enough for a finger on small screens only", () => {
    render(<ArticleComponent article={withSections} />);
    const [folded, beside] = screen.getAllByRole("navigation", { hidden: true });

    for (const link of within(folded).getAllByRole("link", { hidden: true }))
      expect(link).toHaveClass("min-h-11");
    for (const link of within(beside).getAllByRole("link", { hidden: true }))
      expect(link).not.toHaveClass("min-h-11");
  });

  it("fold again when a link is followed", () => {
    const { container } = render(<ArticleComponent article={withSections} />);
    const folded = getFolded(container);
    folded.open = true;

    fireEvent.click(within(folded).getAllByRole("link", { hidden: true })[0]);

    expect(folded.open).toBe(false);
  });

  it("are left out when there is no section", () => {
    const { container } = render(<ArticleComponent article={article()} />);

    expect(container.querySelector("details")).toBeNull();
    expect(screen.queryByRole("navigation", { hidden: true })).toBeNull();
  });

  it("are watched once, not again on every render", () => {
    const { rerender } = render(<ArticleComponent article={withSections} />);
    rerender(<ArticleComponent article={{ ...withSections }} />);

    expect(observe).toHaveBeenCalledTimes(2);
  });
});

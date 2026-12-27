import { ContentName } from "@pc-builder/shared/article";
import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";

import { Paragraph } from "./Paragraph";

const draw = (content: string) =>
  render(<Paragraph content={{ id: "a", type: ContentName.Paragraph, content }} />).container;

it.each([
  ["**bold**", "strong", "bold"],
  ["__bold__", "strong", "bold"],
  ["*italic*", "em", "italic"],
  ["_italic_", "em", "italic"],
  ["~~gone~~", "del", "gone"],
  ["`a **b**`", "code", "a **b**"],
  ["```\nline 1\nline 2\n```", "pre code", "line 1\nline 2\n"],
  ["> quote", "blockquote", "quote"],
  ["- one", "ul > li", "one"],
  ["3. three", "ol[start='3'] > li", "three"],
  ["- one\n  - two", "ul ul > li", "two"],
])("draws %j", (text, selector, expected) => {
  expect(draw(text).querySelector(selector)?.textContent?.trim()).toBe(expected.trim());
});

it("draws the headings below the title of a section, which is an h2", () => {
  draw("# one\n\n## two\n\n### three\n\n###### six");

  const levels = screen
    .getAllByRole("heading")
    .map(({ tagName, textContent }) => [tagName, textContent]);
  expect(levels).toEqual([
    ["H3", "one"],
    ["H4", "two"],
    ["H5", "three"],
    ["H6", "six"],
  ]);
});

it("draws a table, a line, a list of tasks and a picture", () => {
  const container = draw(
    "| Part | W |\n| --- | --: |\n| CPU | 65 |\n\n---\n\n- [x] done\n- [ ] left\n\n![A board](/cdn/a.webp)"
  );

  expect(within(screen.getByRole("table")).getByRole("cell", { name: "CPU" })).toBeVisible();
  expect(container.querySelector("hr")).not.toBeNull();
  expect(screen.getAllByRole("checkbox").map((box) => (box as HTMLInputElement).checked)).toEqual([
    true,
    false,
  ]);
  expect(screen.getByRole("img", { name: "A board" })).toHaveAttribute("src", "/cdn/a.webp");
});

it("opens the other sites in a new tab", () => {
  draw("[guide](/guide) and [a site](https://example.com), https://example.org");

  expect(screen.getByRole("link", { name: "guide" })).toHaveAttribute("href", "/guide");
  expect(screen.getByRole("link", { name: "guide" })).not.toHaveAttribute("target");
  for (const name of ["a site", "https://example.org"]) {
    expect(screen.getByRole("link", { name })).toHaveAttribute("target", "_blank");
    expect(screen.getByRole("link", { name })).toHaveAttribute("rel", "noopener noreferrer");
  }
});

it("never runs what is written", () => {
  const container = draw(
    "[a](javascript:alert(1)) ![b](data:text/html,x) <img src=x onerror=alert(1)>\n\n<script>alert(1)</script>"
  );

  expect(container.querySelector("a, img, script")).toBeNull();
  expect(container).toHaveTextContent("a b <img src=x onerror=alert(1)> <script>alert(1)</script>");
});

it("leaves the usual texts of an article as they are written", () => {
  const text = "Chân CLR_CMOS, 2 * 3 * 4, khoảng 5-10 phút.\nDòng hai 😀 \\*không nghiêng\\*";
  const container = draw(text);

  expect(container.querySelectorAll("br")).toHaveLength(1);
  expect(container.querySelector("em, strong, li")).toBeNull();
  expect(container).toHaveTextContent(
    "Chân CLR_CMOS, 2 * 3 * 4, khoảng 5-10 phút. Dòng hai 😀 *không nghiêng*"
  );
});

it("keeps the notes of two paragraphs apart", () => {
  const block = (id: string) => ({
    id,
    type: ContentName.Paragraph as const,
    content: "x[^1]\n\n[^1]: note",
  });
  const { container } = render(
    <>
      <Paragraph content={block("a")} />
      <Paragraph content={block("b")} />
    </>
  );

  const ids = [...container.querySelectorAll("[id]")].map(({ id }) => id);
  expect(ids.length).toBeGreaterThan(2);
  expect(new Set(ids).size).toBe(ids.length);
});

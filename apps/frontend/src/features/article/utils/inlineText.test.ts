import { describe, expect, it } from "vitest";

import { Edit, isSafeHref, linkTo, toggleMark } from "./inlineText";

it.each([
  ["https://example.com/a?b=c", true],
  ["http://example.com", true],
  ["mailto:a@example.com", true],
  ["/guide", true],
  ["#part", true],
  ["JavaScript:alert(1)", false],
  ["java\nscript:alert(1)", false],
  ["data:text/html,x", false],
  ["//example.com", false],
  ["/\\example.com", false],
  ["example.com", false],
])("tells whether %j can be a link: %s", (href, safe) => expect(isSafeHref(href)).toBe(safe));

describe("the changes of the text", () => {
  /** Applies a change to a text in which | are the ends of the selection. */
  const change = (marked: string, edit: (text: string, start: number, end: number) => Edit) => {
    const [before, selected, after] = marked.split("|");
    const text = before + selected + after;
    const { from, to, insert, select } = edit(text, before.length, before.length + selected.length);
    const next = text.slice(0, from) + insert + text.slice(to);
    return [next.slice(0, select[0]), next.slice(...select), next.slice(select[1])].join("|");
  };

  it.each([
    ["a |b| c", "a **|b|** c"],
    ["a |b |c", "a **|b|** c"],
    ["a **|b|** c", "a |b| c"],
    ["a |**b**| c", "a |b| c"],
    ["a || c", "a **||** c"],
  ])("makes the selection of %j bold, or not", (from, to) => {
    expect(change(from, (...at) => toggleMark("**", ...at))).toBe(to);
  });

  it("makes the selection italic, also in a bold text", () => {
    expect(change("a **|b|** c", (...at) => toggleMark("_", ...at))).toBe("a **_|b|_** c");
    expect(change("a **_|b|_** c", (...at) => toggleMark("_", ...at))).toBe("a **|b|** c");
  });

  it("links the selection, and leaves the address to write", () => {
    expect(change("see |this| now", (...at) => linkTo(...at))).toBe("see [this](|https://|) now");
    expect(change("see || now", (...at) => linkTo(...at))).toBe("see [||](https://) now");
    expect(change("see |this| now", (...at) => linkTo(...at, "/guide"))).toBe(
      "see [this](/guide)|| now"
    );
  });
});

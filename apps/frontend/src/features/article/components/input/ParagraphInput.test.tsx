import { ContentName } from "@pc-builder/shared/article";
import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { expect, it, vi } from "vitest";

import { ParagraphInput } from "./ParagraphInput";

function draw(content: string, start: number, end: number) {
  const onChange = vi.fn();
  function Block() {
    const [item, setItem] = useState({ type: ContentName.Paragraph as const, content });
    const change = (changes: { content?: string }) => {
      onChange(changes);
      setItem((old) => ({ ...old, ...changes }));
    };
    return <ParagraphInput item={item} onChange={change} />;
  }
  render(<Block />);
  const text = screen.getByRole<HTMLTextAreaElement>("textbox");
  text.focus();
  text.setSelectionRange(start, end);
  return { text, onChange };
}

it.each([
  ["the button", () => fireEvent.click(screen.getByRole("button", { name: "Bold" }))],
  ["Ctrl+B", (text: HTMLElement) => fireEvent.keyDown(text, { key: "b", ctrlKey: true })],
])("makes the selected text bold with %s", (_, act) => {
  const { text, onChange } = draw("one two", 4, 7);
  act(text);

  expect(onChange).toHaveBeenLastCalledWith({ content: "one **two**" });
  expect(text).toHaveFocus();
  expect(text.value.slice(text.selectionStart, text.selectionEnd)).toBe("two");
});

it.each([
  ["the button", () => fireEvent.click(screen.getByRole("button", { name: "Italic" }))],
  ["Ctrl+I", (text: HTMLElement) => fireEvent.keyDown(text, { key: "i", ctrlKey: true })],
])("makes the selected text italic with %s", (_, act) => {
  const { text, onChange } = draw("one two", 4, 7);
  act(text);

  expect(onChange).toHaveBeenLastCalledWith({ content: "one _two_" });
});

it.each([
  ["the button", () => fireEvent.click(screen.getByRole("button", { name: "Link" }))],
  ["Ctrl+K", (text: HTMLElement) => fireEvent.keyDown(text, { key: "k", ctrlKey: true })],
])("links the selected text with %s", (_, act) => {
  const { text, onChange } = draw("one two", 4, 7);
  act(text);

  expect(onChange).toHaveBeenLastCalledWith({ content: "one [two](https://)" });
  expect(text.value.slice(text.selectionStart, text.selectionEnd)).toBe("https://");
});

it("keeps the selection when a button is pressed", () => {
  draw("one two", 4, 7);
  // False when the browser is kept from moving the focus
  expect(fireEvent.mouseDown(screen.getByRole("button", { name: "Bold" }))).toBe(false);
});

it("links the selected text to a pasted address, and leaves the other pastes", () => {
  const { text, onChange } = draw("one two", 4, 7);
  const paste = (data: string) => fireEvent.paste(text, { clipboardData: { getData: () => data } });

  expect(paste("some words")).toBe(true);
  expect(onChange).not.toHaveBeenCalled();
  expect(paste("https://example.com ")).toBe(false);
  expect(onChange).toHaveBeenLastCalledWith({ content: "one [two](https://example.com)" });

  text.setSelectionRange(0, 0);
  expect(paste("https://example.com")).toBe(true);
});

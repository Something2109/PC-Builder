import { Content, ContentName } from "@pc-builder/shared/article";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Profiler } from "react";
import { beforeEach, expect, it, vi } from "vitest";

import { GenericItemTreeStore } from "@/utils/tree";

import { ArticleTreeItemData, mapContentToTreeNodes } from "../../utils/articleTreeMapper";
import { ContentListInput } from "./ContentListInput";

/** The texts of the paragraphs which were drawn, in order. */
const drawn = vi.hoisted((): string[] => []);
const onRender = vi.fn();

vi.mock("./ParagraphInput", async (load) => {
  const { ParagraphInput } = await load<typeof import("./ParagraphInput")>();
  return {
    ParagraphInput: (props: Parameters<typeof ParagraphInput>[0]) => {
      drawn.push(props.content.content);
      return ParagraphInput(props);
    },
  };
});

const paragraphs = (...texts: string[]): Content[] =>
  texts.map((content) => ({ id: content, type: ContentName.Paragraph, content }));

const storeOf = (contents: Content[]) =>
  new GenericItemTreeStore<ArticleTreeItemData>(mapContentToTreeNodes(contents));

const editor = (store: GenericItemTreeStore<ArticleTreeItemData>) => (
  <Profiler id="editor" onRender={onRender}>
    <ContentListInput store={store} />
  </Profiler>
);

const texts = () =>
  screen.getAllByRole("textbox").map((input) => (input as HTMLInputElement).value);

function forget() {
  drawn.length = 0;
  onRender.mockClear();
}

beforeEach(forget);

it("draws only the block which is written", () => {
  render(editor(storeOf(paragraphs("a", "b", "c"))));
  forget();

  fireEvent.change(screen.getByDisplayValue("b"), { target: { value: "new" } });

  expect(drawn).toEqual(["new"]);
});

it("draws only the block which is added, and once", () => {
  render(editor(storeOf(paragraphs("a", "b", "c"))));
  forget();

  fireEvent.click(screen.getByRole("button", { name: /Add Paragraph/ }));

  expect(texts()).toEqual(["a", "b", "c", ""]);
  expect(drawn).toEqual([""]);
  expect(onRender).toHaveBeenCalledTimes(1);
});

it("draws no text again when the blocks move, are deleted or get the focus", async () => {
  const store = storeOf(paragraphs("a", "b", "c"));
  render(editor(store));
  forget();

  act(() => store.updateChildren(store.root.id, ["c", "a", "b"]));
  expect(texts()).toEqual(["c", "a", "b"]);

  act(() => store.deleteNode("a"));
  expect(texts()).toEqual(["c", "b"]);

  const [first, second] = screen.getAllByRole("treeitem");
  act(() => first.focus());
  fireEvent.keyDown(first, { code: "ArrowDown", key: "ArrowDown" });
  await waitFor(() => expect(second).toHaveFocus());

  expect(drawn).toEqual([]);
});

it("shows the blocks of another article", () => {
  const { rerender } = render(editor(storeOf(paragraphs("a", "b"))));

  const other = storeOf(paragraphs("a", "z"));
  other.setNodeItem("a", { type: ContentName.Paragraph, content: "changed" });
  rerender(editor(other));
  expect(texts()).toHaveLength(2);
  expect(texts()[1]).toBe("z");

  // It listens to the new article, too
  fireEvent.click(screen.getByRole("button", { name: /Add Paragraph/ }));
  expect(texts()).toHaveLength(3);
});

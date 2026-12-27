import { ArticleDtoSchema, Content, ContentName, createBlock } from "@pc-builder/shared/article";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { GenericItemTreeStore } from "@/utils/tree";

import {
  ArticleTreeItemData,
  mapContentToTreeNodes,
  mapTreeNodesToContent,
} from "../../utils/articleTreeMapper";
import { ContentListInput } from "./ContentListInput";

const { uploadFile } = vi.hoisted(() => ({ uploadFile: vi.fn() }));
vi.mock("@/features/article/components/utils", () => ({ uploadFile }));

const image: Content = {
  ...{ id: "i", type: ContentName.Image, src: "/cdn/a.webp" },
  ...{ alt: "A mainboard", caption: "Old" },
};

function draw(contents: Content[]) {
  const store = new GenericItemTreeStore<ArticleTreeItemData>(mapContentToTreeNodes(contents));
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ContentListInput store={store} />
    </QueryClientProvider>
  );
  return () => mapTreeNodesToContent(store.tree.children);
}

it.each(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"])(
  "leaves the %s key to the text which is being written",
  async (code) => {
    draw([
      { id: "a", type: ContentName.Paragraph, content: "first" },
      { id: "b", type: ContentName.Paragraph, content: "second" },
      { id: "c", type: ContentName.Paragraph, content: "third" },
    ]);
    const text = screen.getByDisplayValue("second");
    act(() => text.focus());

    // False when the key was taken from the text
    let kept = true;
    await act(async () => {
      kept = fireEvent.keyDown(text, { code, key: code });
      fireEvent.keyUp(text, { code, key: code });
      await new Promise((resolve) => setTimeout(resolve, 50));
    });

    expect(kept).toBe(true);
    expect(text).toHaveFocus();
  }
);

it("still moves between the blocks with the arrows", async () => {
  draw([
    { id: "a", type: ContentName.Paragraph, content: "first" },
    { id: "b", type: ContentName.Paragraph, content: "second" },
  ]);
  const [first, second] = screen.getAllByRole("treeitem");
  act(() => first.focus());

  fireEvent.keyDown(first, { code: "ArrowDown", key: "ArrowDown" });

  await waitFor(() => expect(second).toHaveFocus());
});

it("keeps the description of a picture when its caption changes, not when it is removed", () => {
  const content = draw([image]);

  fireEvent.change(screen.getByDisplayValue("Old"), { target: { value: "New" } });
  expect(content()).toEqual([{ ...image, caption: "New" }]);

  fireEvent.click(screen.getByRole("button", { name: "Remove Image" }));
  expect(content()[0]).not.toHaveProperty("alt", "A mainboard");
});

it("keeps a block which is dropped on a paragraph, which cannot hold it", async () => {
  const content = draw([
    { id: "a", type: ContentName.Paragraph, content: "first" },
    { id: "b", type: ContentName.Paragraph, content: "second" },
  ]);
  const [first, second] = screen.getAllByRole("treeitem");
  vi.spyOn(second, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 500, 100));
  const dataTransfer = { setData: vi.fn(), getData: vi.fn(), setDragImage: vi.fn(), types: [] };
  const middle = { dataTransfer, clientX: 100, clientY: 50 };

  await act(async () => {
    fireEvent.dragStart(within(first).getByRole("button", { name: "Move or change" }), {
      dataTransfer,
    });
  });
  await act(async () => {
    fireEvent.dragOver(second, middle);
    fireEvent.drop(second, middle);
    await new Promise((resolve) => setTimeout(resolve, 50));
  });

  expect(content().map(({ id }) => id)).toEqual(["b", "a"]);
});

it("keeps the caption which is written while the picture is sent", async () => {
  let finish = (_url: string) => {};
  uploadFile.mockReturnValue(new Promise<string>((resolve) => (finish = resolve)));
  const saved = draw([{ id: "i", type: ContentName.Image, src: "", caption: "" }]);

  const input = document.querySelector<HTMLInputElement>('input[type="file"]')!;
  fireEvent.change(input, { target: { files: [new File(["x"], "a.png")] } });
  await waitFor(() => expect(uploadFile).toHaveBeenCalled());
  fireEvent.change(screen.getByPlaceholderText("Write a caption..."), {
    target: { value: "A new board" },
  });
  await act(async () => finish("/cdn/b.webp"));

  await waitFor(() =>
    expect(saved()).toEqual([
      { id: "i", type: ContentName.Image, src: "/cdn/b.webp", caption: "A new board" },
    ])
  );
});

it.each([
  ["Add Paragraph", ContentName.Paragraph],
  ["Add Section", ContentName.Section],
  ["Add List", ContentName.List],
  ["Add Image", ContentName.Image],
])("adds a block with %s", (name, type) => {
  const saved = draw([]);
  fireEvent.click(screen.getByRole("button", { name: new RegExp(`${name}$`) }));

  expect(saved()).toEqual([{ ...createBlock(type), id: expect.any(String) }]);
});

it.each([
  { id: "a", type: ContentName.Paragraph, content: "old" },
  { id: "a", type: ContentName.Section, title: "old", content: [] },
  { id: "a", type: ContentName.Image, src: "/cdn/a.webp", caption: "old" },
] as Content[])("can be saved when the text of a block is emptied: %o", (block) => {
  const saved = draw([block]);
  fireEvent.change(screen.getByDisplayValue("old"), { target: { value: "" } });

  const dto = { title: "Title", standfirst: "", content: saved() };
  expect(ArticleDtoSchema.safeParse(dto).error).toBeUndefined();
});

it("shows a text which is changed from the outside", () => {
  const store = new GenericItemTreeStore<ArticleTreeItemData>(
    mapContentToTreeNodes([{ id: "a", type: ContentName.Paragraph, content: "old" }])
  );
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ContentListInput store={store} />
    </QueryClientProvider>
  );
  act(() => store.setNodeItem("a", { type: ContentName.Paragraph, content: "new" }));

  expect(screen.getByDisplayValue("new")).toBeInTheDocument();
});

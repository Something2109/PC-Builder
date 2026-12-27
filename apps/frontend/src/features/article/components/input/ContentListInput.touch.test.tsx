import { Content, ContentName } from "@pc-builder/shared/article";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { GenericItemTreeStore } from "@/utils/tree";

import {
  ArticleTreeItemData,
  mapContentToTreeNodes,
  mapTreeNodesToContent,
} from "../../utils/articleTreeMapper";
import { ContentListInput } from "./ContentListInput";

const text = (id: string): Content => ({ id, type: ContentName.Paragraph, content: id });
const section = (id: string, ...content: Content[]): Content => ({
  ...{ id, type: ContentName.Section, title: id, content },
});

function draw(...contents: Content[]) {
  const store = new GenericItemTreeStore<ArticleTreeItemData>(mapContentToTreeNodes(contents));
  render(<ContentListInput store={store} />);

  /** The blocks as "a [b c] d" */
  const outline = (blocks = mapTreeNodesToContent(store.tree.children)): string =>
    blocks
      .map((block) =>
        block.type === ContentName.Section || block.type === ContentName.List
          ? `${block.type === ContentName.Section ? block.title : "list"} [${outline(block.content)}]`
          : block.type === ContentName.Paragraph
            ? block.content || "new"
            : "image"
      )
      .join(" ");
  return outline;
}

const block = (id: string) => screen.getByDisplayValue(id).closest<HTMLElement>("[role=treeitem]")!;
const handle = (id: string) => within(block(id)).getByRole("button", { name: "Move or change" });

/** Each block is 100 px high, in the order of the page: jsdom has no layout. */
function layOut() {
  const blocks = screen.getAllByRole("treeitem");
  blocks.forEach((element, index) => {
    vi.spyOn(element, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, index * 100, 300, 100)
    );
  });
  document.elementFromPoint = (_, y) => blocks[Math.floor(y / 100)] ?? null;
}

const pointer = (y: number, pointerType = "touch") => ({
  ...{ pointerId: 1, pointerType, clientX: 25, clientY: y, button: 0, isPrimary: true },
});

async function dragByTouch(id: string, from: number, to: number, end = "pointerUp") {
  const button = handle(id);
  await act(async () => {
    fireEvent.pointerDown(button, pointer(from));
    fireEvent.pointerMove(button, pointer((from + to) / 2));
    fireEvent.pointerMove(button, pointer(to));
  });
  await act(async () => {
    fireEvent[end as "pointerUp"](button, pointer(to));
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
}

beforeEach(() => {
  Element.prototype.setPointerCapture = vi.fn();
  Element.prototype.scrollIntoView = vi.fn();
  window.scrollBy = vi.fn();
});

describe("dragging by touch", () => {
  it("moves the block to where the finger leaves it", async () => {
    const outline = draw(text("a"), text("b"), text("c"));
    layOut();

    await dragByTouch("a", 50, 290);

    expect(outline()).toBe("b c a");
  });

  it("moves the block into a section", async () => {
    const outline = draw(section("s"), text("a"));
    layOut();

    await dragByTouch("a", 150, 50);

    expect(outline()).toBe("s [a]");
  });

  it("leaves the block when the browser takes the touch back, and can drag it again", async () => {
    const outline = draw(text("a"), text("b"), text("c"));
    layOut();

    await dragByTouch("a", 50, 290, "pointerCancel");
    expect(outline()).toBe("a b c");

    await dragByTouch("a", 50, 290);
    expect(outline()).toBe("b c a");
  });

  it("does not open the menu after a drag", async () => {
    draw(text("a"), text("b"));
    layOut();

    await dragByTouch("a", 50, 190);
    fireEvent.click(handle("a"));

    expect(screen.queryByText("Delete Block")).toBeNull();
  });

  it("leaves the mouse to the drag of the browser", () => {
    draw(text("a"), text("b"));

    fireEvent.pointerDown(handle("a"), pointer(50));
    expect(handle("a").draggable).toBe(false);

    fireEvent.pointerDown(handle("a"), pointer(50, "mouse"));
    expect(handle("a").draggable).toBe(true);
  });
});

describe("the menu of a block", () => {
  const choose = (id: string, item: RegExp, group?: string) => {
    fireEvent.click(handle(id));
    const scope = group ? within(screen.getByRole("group", { name: group })) : screen;
    fireEvent.click(scope.getByRole("button", { name: item }));
  };

  it("opens with a tap on the handle", () => {
    const outline = draw(text("a"), text("b"));

    choose("a", /Move Down/);

    expect(outline()).toBe("b a");
  });

  it("adds a block inside a section, and only there", async () => {
    const outline = draw(section("s", text("a")), text("b"));

    choose("s", /Paragraph/, "Add Inside");
    expect(outline()).toBe("s [a new] b");
    // Ready to be written
    await waitFor(() => expect(screen.getByDisplayValue("")).toHaveFocus());

    fireEvent.click(handle("b"));
    expect(screen.queryByRole("group", { name: "Add Inside" })).toBeNull();
  });

  it("cannot move the first block up nor the last one down, among its own siblings", () => {
    draw(section("s", text("a"), text("b")), text("c"));

    fireEvent.click(handle("a"));
    expect(screen.getByRole("button", { name: /Move Up/ })).toBeDisabled();
    fireEvent.pointerDown(document.body);

    fireEvent.click(handle("b"));
    expect(screen.getByRole("button", { name: /Move Down/ })).toBeDisabled();
  });

  it("leaves a long touch on a text to the copy and paste of the browser", () => {
    draw(text("a"));
    const press = (pointerType: string) => {
      const event = new MouseEvent("contextmenu", { bubbles: true, cancelable: true });
      Object.defineProperty(event, "pointerType", { value: pointerType });
      return fireEvent(screen.getByDisplayValue("a"), event);
    };

    expect(press("touch")).toBe(true);
    expect(screen.queryByText("Delete Block")).toBeNull();

    expect(press("mouse")).toBe(false);
    expect(screen.getByText("Delete Block")).toBeInTheDocument();
  });
});

it("opens the sections of the article, and offers to fill an empty one", async () => {
  const outline = draw(section("s", section("deep", text("a"))), section("empty"));
  expect(screen.getByDisplayValue("a")).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Write here" }));

  expect(outline()).toBe("s [deep [a]] empty [new]");
  await waitFor(() => expect(screen.getByDisplayValue("")).toHaveFocus());
});

it("goes to the block which is added at the end", async () => {
  draw(text("a"));

  fireEvent.click(screen.getByRole("button", { name: /Add Section/ }));

  await waitFor(() => expect(screen.getByDisplayValue("")).toHaveFocus());
  expect(screen.getByRole("button", { name: "Write here" })).toBeInTheDocument();
});

it("closes a section with its button, not when its title is pressed to be written", () => {
  draw(section("s", text("a")));

  fireEvent.click(screen.getByDisplayValue("s"));
  expect(screen.getByDisplayValue("a")).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Collapse" }));
  expect(screen.queryByDisplayValue("a")).toBeNull();
});

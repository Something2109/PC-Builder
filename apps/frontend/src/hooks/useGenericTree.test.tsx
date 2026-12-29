import { act, render, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { GenericItemTreeStore } from "../utils/tree";
import { useGenericTree } from "./useGenericTree";

interface NodeData {
  folder: boolean;
  label: string;
}

function makeStore() {
  return new GenericItemTreeStore<NodeData>([
    {
      id: "folder-a",
      name: "A",
      item: { folder: true, label: "Folder A" },
      children: [
        {
          id: "leaf-a1",
          name: "A1",
          item: { folder: false, label: "Leaf A1" },
          children: [],
        },
        {
          id: "folder-a2",
          name: "A2",
          item: { folder: true, label: "Folder A2" },
          children: [],
        },
      ],
    },
    {
      id: "folder-b",
      name: "B",
      item: { folder: true, label: "Folder B" },
      children: [],
    },
  ]);
}

describe("useGenericTree", () => {
  it("applies initialExpandedItems, custom getItemName, and isItemFolder", () => {
    const store = makeStore();
    const { result } = renderHook(() =>
      useGenericTree(store, {
        indent: 16,
        initialExpandedItems: () => ["folder-a"],
        getItemName: (node) => node.item?.label ?? node.name,
        isItemFolder: (node) => node.item?.folder ?? false,
      })
    );

    expect(result.current.getState().expandedItems).toEqual(["folder-a"]);
    expect(result.current.getItemInstance("folder-a").getItemName()).toBe("Folder A");
    expect(result.current.getItemInstance("folder-a").isFolder()).toBe(true);
    expect(result.current.getItemInstance("leaf-a1").isFolder()).toBe(false);
  });

  it("rebuilds when the store changes and unsubscribes on unmount", () => {
    const store = makeStore();
    const { result, unmount } = renderHook(() =>
      useGenericTree(store, { initialExpandedItems: () => ["folder-a"] })
    );

    act(() => {
      store.addNode({ id: "folder-c", name: "C", children: [] });
    });
    expect(
      result.current
        .getItemInstance(store.root.id)
        .getChildren()
        .map((item) => item.getId())
    ).toContain("folder-c");

    unmount();
    expect(() => store.addNode({ id: "folder-d", name: "D", children: [] })).not.toThrow();
  });

  it("validates drop targets in canDrop", () => {
    const store = makeStore();
    const { result } = renderHook(() =>
      useGenericTree(store, {
        isItemFolder: (node) => node.id === store.root.id || Boolean(node.item?.folder),
      })
    );
    const canDrop = result.current.getConfig().canDrop!;
    const item = (id: string) => result.current.getItemInstance(id);

    expect(canDrop([item("leaf-a1")], { item: item("missing") })).toBe(false);
    expect(canDrop([item("folder-b")], { item: item("leaf-a1") })).toBe(false);
    expect(canDrop([item("folder-a")], { item: item("folder-a") })).toBe(false);
    expect(canDrop([item("folder-a")], { item: item("folder-a2") })).toBe(false);
    expect(canDrop([item("leaf-a1")], { item: item("folder-b") })).toBe(true);
    expect(canDrop([item("leaf-a1")], { item: item(store.root.id) })).toBe(true);
  });

  it("moves dragged items to the target position in onDrop", () => {
    const store = makeStore();
    const { result } = renderHook(() => useGenericTree(store));
    const onDrop = result.current.getConfig().onDrop!;
    const item = (id: string) => result.current.getItemInstance(id);

    act(() => {
      onDrop([item("leaf-a1")], {
        item: item("folder-a"),
        childIndex: 1,
        insertionIndex: 2,
        dragLineIndex: 2,
        dragLineLevel: 1,
      });
    });

    expect(store.getNode("folder-a")?.children).toEqual(["folder-a2", "leaf-a1"]);

    act(() => {
      onDrop([item("leaf-a1")], { item: item("folder-b") });
    });

    expect(store.getNode("folder-a")?.children).toEqual(["folder-a2"]);
    expect(store.getNode("folder-b")?.children).toEqual(["leaf-a1"]);
  });

  it("ignores tree navigation hotkeys originating inside a textarea", () => {
    const store = makeStore();

    function TreeFixture() {
      const tree = useGenericTree(store, { initialExpandedItems: () => ["folder-a"] });
      return (
        <div {...tree.getContainerProps()} data-testid="tree">
          <textarea data-testid="editor" />
        </div>
      );
    }

    const { getByTestId } = render(<TreeFixture />);
    const textarea = getByTestId("editor");
    const event = new KeyboardEvent("keydown", {
      key: "ArrowDown",
      bubbles: true,
      cancelable: true,
    });

    textarea.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });
});

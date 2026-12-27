import { describe, expect, it, vi } from "vitest";

import { GenericItemTreeNode, GenericItemTreeStore, GenericTreeHandler } from "./tree";

const node = (id: string, children: GenericItemTreeNode<number>[] = [], item?: number) => ({
  id,
  name: id,
  item,
  children,
});

/** a -> (a1, a2 -> (a21)), b */
const sample = () => [node("a", [node("a1"), node("a2", [node("a21")])]), node("b")];

const names = (tree: GenericItemTreeNode<number>): unknown => ({
  [tree.name]: tree.children.map(names),
});

describe("GenericTreeHandler", () => {
  it("flattens a nested tree and rebuilds it in the same order", () => {
    const handler = new GenericTreeHandler<number>(sample());

    expect(handler.root.children).toEqual(["a", "b"]);
    expect(handler.getNode("a21")).toMatchObject({ parent: "a2", children: [] });
    expect(names(handler.tree)).toEqual({
      root: [{ a: [{ a1: [] }, { a2: [{ a21: [] }] }] }, { b: [] }],
    });
  });

  it("generates an id for nodes without one", () => {
    const handler = new GenericTreeHandler<number>([{ name: "x", children: [] }]);
    const [id] = handler.root.children;

    expect(id).toEqual(expect.any(String));
    expect(handler.getNode(id)).toMatchObject({ name: "x" });
  });

  it("checks descendants at any depth", () => {
    const handler = new GenericTreeHandler<number>(sample());

    expect(handler.isDescendant("a", "a21")).toBe(true);
    expect(handler.isDescendant("a2", "a1")).toBe(false);
    expect(handler.isDescendant("a21", "a")).toBe(false);
    expect(handler.isDescendant("a", "missing")).toBe(false);
  });

  it("adds a sub tree under a parent", () => {
    const handler = new GenericTreeHandler<number>(sample());

    const id = handler.addNode(node("c", [node("c1")]), "b");

    expect(id).toBe("c");
    expect(handler.getNode("b")!.children).toEqual(["c"]);
    expect(handler.getNode("c1")!.parent).toBe("c");
  });

  it("refuses to add under a missing parent", () => {
    const handler = new GenericTreeHandler<number>(sample());

    expect(() => handler.addNode(node("c"), "missing")).toThrow();
  });

  it("deletes a node with all its descendants", () => {
    const handler = new GenericTreeHandler<number>(sample());

    handler.deleteNode("a");

    expect(handler.root.children).toEqual(["b"]);
    for (const id of ["a", "a1", "a2", "a21"]) expect(handler.getNode(id)).toBeNull();
  });

  it("reorders the children of a node", () => {
    const handler = new GenericTreeHandler<number>(sample());

    handler.updateChildren("a", ["a2", "a1"]);

    expect(handler.getNode("a")!.children).toEqual(["a2", "a1"]);
  });

  it("moves a node to a new parent", () => {
    const handler = new GenericTreeHandler<number>(sample());

    handler.updateChildren("b", ["a1"]);

    expect(handler.getNode("a")!.children).toEqual(["a2"]);
    expect(handler.getNode("a1")!.parent).toBe("b");
    expect(names(handler.tree)).toEqual({
      root: [{ a: [{ a2: [{ a21: [] }] }] }, { b: [{ a1: [] }] }],
    });
  });

  it("updates the item of a node", () => {
    const handler = new GenericTreeHandler<number>(sample());

    handler.updateItem("a1", 42);

    expect(handler.getNode("a1")!.item).toBe(42);
    expect(handler.tree.children[0].children[0].item).toBe(42);
  });
});

describe("GenericItemTreeStore", () => {
  it("caches the tree until a structural change", () => {
    const store = new GenericItemTreeStore<number>(sample());
    const first = store.get();

    expect(store.get()).toBe(first);

    store.addNode(node("c"));

    expect(store.get()).not.toBe(first);
    expect(store.root.children).toEqual(["a", "b", "c"]);
  });

  it("notifies the tree subscribers of structural changes until they unsubscribe", () => {
    const store = new GenericItemTreeStore<number>(sample());
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);

    store.addNode(node("c"));
    store.updateChildren("a", ["a2", "a1"]);
    store.deleteNode("b");

    expect(listener).toHaveBeenCalledTimes(3);

    unsubscribe();
    store.deleteNode("c");

    expect(listener).toHaveBeenCalledTimes(3);
  });

  it("notifies only the node subscribers when an item changes", () => {
    const store = new GenericItemTreeStore<number>(sample());
    const treeListener = vi.fn();
    const nodeListener = vi.fn();
    const otherListener = vi.fn();
    store.subscribe(treeListener);
    const [subscribe, getSnapshot] = store.subscribeNode("a1");
    subscribe(nodeListener);
    store.subscribeNode("b")[0](otherListener);

    const before = store.get();
    store.setNodeItem("a1", 7);

    expect(getSnapshot()).toBe(7);
    expect(nodeListener).toHaveBeenCalledTimes(1);
    expect(otherListener).not.toHaveBeenCalled();
    expect(treeListener).not.toHaveBeenCalled();
    // The cached tree is rebuilt with the new item.
    expect(store.get()).not.toBe(before);
    expect(store.get().children[0].children[0].item).toBe(7);
  });

  it("drops the node listeners of a deleted sub tree", () => {
    const store = new GenericItemTreeStore<number>(sample());
    const listener = vi.fn();
    store.subscribeNode("a21")[0](listener);

    store.deleteNode("a");
    store.setNodeItem("a21", 1);

    expect(listener).not.toHaveBeenCalled();
  });

  it("lets the component of a deleted node unsubscribe, which it does after the deletion", () => {
    const store = new GenericItemTreeStore<number>(sample());
    const unsubscribe = store.subscribeNode("a1")[0](vi.fn());

    store.deleteNode("a1");

    expect(unsubscribe).not.toThrow();
  });
});

import type { GenericTreeStore, GenericFlattenItemTreeNode } from "../utils/tree";

import {
  type FeatureImplementation,
  type HotkeysCoreDataRef,
  hotkeysCoreFeature,
  syncDataLoaderFeature,
  dragAndDropFeature,
  keyboardDragAndDropFeature,
  isOrderedDragTarget,
} from "@headless-tree/core";
import { useTree } from "@headless-tree/react";
import { useEffect, useState } from "react";

/**
 * The hotkeys of the library, which only leaves the keys to an `<input>`: in a `<textarea>`,
 * the arrows, Home and End would move between the items and not in the text.
 */
const hotkeysOutsideTextFeature: FeatureImplementation = {
  ...hotkeysCoreFeature,
  onTreeMount: (tree, element) => {
    hotkeysCoreFeature.onTreeMount?.(tree, element);

    const { current } = tree.getDataRef<HotkeysCoreDataRef>();
    const handler = current.keydownHandler;
    if (!handler) return;

    element.removeEventListener("keydown", handler);
    // The feature removes the handler it finds here when the tree is unmounted
    current.keydownHandler = (e) => {
      if (!(e.target instanceof HTMLTextAreaElement)) handler(e);
    };
    element.addEventListener("keydown", current.keydownHandler);
  },
};

export interface UseGenericTreeOptions<T> {
  indent?: number;
  isItemFolder?: (node: GenericFlattenItemTreeNode<T>) => boolean;
  getItemName?: (node: GenericFlattenItemTreeNode<T>) => string;
  /** The folders which are open at the start. */
  initialExpandedItems?: () => string[];
}

export function useGenericTree<T>(
  treeStore: GenericTreeStore<T>,
  options: UseGenericTreeOptions<T> = {}
) {
  const { indent = 20, isItemFolder = () => true, getItemName = (node) => node.name } = options;

  const [expandedItems] = useState(() => options.initialExpandedItems?.() ?? []);

  const tree = useTree<GenericFlattenItemTreeNode<T>>({
    indent,
    initialState: { expandedItems },
    rootItemId: treeStore.root.id,
    getItemName: (item) => getItemName(item.getItemData()),
    isItemFolder: (item) => isItemFolder(item.getItemData()),
    seperateDragHandle: true,
    dataLoader: {
      getItem: (itemId) =>
        treeStore.getNode(itemId) ?? {
          id: itemId,
          parent: null,
          children: [],
          name: "",
        },
      getChildren: (itemId) => treeStore.getNode(itemId)?.children ?? [],
    },
    features: [
      syncDataLoaderFeature,
      hotkeysOutsideTextFeature,
      dragAndDropFeature,
      keyboardDragAndDropFeature,
    ],
    // In one change: createOnDropHandler first takes the items away, which unmounts them
    onDrop: (items, target) => {
      const moved = items.map((item) => item.getId());
      const parentId = target.item.getId();
      const children = (treeStore.getNode(parentId)?.children ?? []).filter(
        (id) => !moved.includes(id)
      );
      const index = isOrderedDragTarget(target) ? target.insertionIndex : children.length;
      treeStore.updateChildren(parentId, children.toSpliced(index, 0, ...moved));
    },
    canDrop: (items, target) => {
      const targetId = target.item.getId();
      const node = treeStore.getNode(targetId);
      if (!node) return false;
      // An item which is not a folder never shows its children, so they would be lost
      if (targetId !== treeStore.root.id && !isItemFolder(node)) return false;

      return !items.some((dragged) => {
        const draggedId = dragged.getId();
        return draggedId === targetId || treeStore.isDescendant(draggedId, targetId);
      });
    },
  });

  // The library keeps its own list of the items in the state of React, and draws the tree when
  // it is rebuilt. Following the structure with useSyncExternalStore too would draw it twice.
  useEffect(() => {
    tree.rebuildTree();
    return treeStore.subscribe(() => tree.rebuildTree());
  }, [treeStore, tree]);

  return tree;
}

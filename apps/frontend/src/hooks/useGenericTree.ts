import type { GenericTreeStore, GenericFlattenItemTreeNode } from "../utils/tree";

import {
  type FeatureImplementation,
  type HotkeysCoreDataRef,
  hotkeysCoreFeature,
  syncDataLoaderFeature,
  dragAndDropFeature,
  keyboardDragAndDropFeature,
  createOnDropHandler,
} from "@headless-tree/core";
import { useTree } from "@headless-tree/react";
import { useEffect } from "react";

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
}

export function useGenericTree<T>(
  treeStore: GenericTreeStore<T>,
  options: UseGenericTreeOptions<T> = {}
) {
  const { indent = 20, isItemFolder = () => true, getItemName = (node) => node.name } = options;

  const tree = useTree<GenericFlattenItemTreeNode<T>>({
    indent,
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
    onDrop: createOnDropHandler((parentItem, newChildren) => {
      const parentId = parentItem.getId();
      treeStore.updateChildren(parentId, newChildren);
    }),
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

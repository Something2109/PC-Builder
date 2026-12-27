"use client";

import { Content as ArticleContent, ContentName } from "@pc-builder/shared/article";
import { useEffect, useRef } from "react";

import { ContextMenuWrapper } from "@/components/ui/ContextMenu";
import { useGenericTree } from "@/hooks/useGenericTree";
import { GenericItemTreeStore, GenericFlattenItemTreeNode } from "@/utils/tree";

import { ArticleTreeItemData } from "../../utils/articleTreeMapper";
import { ArticleContextMenu } from "../form/ContextMenu";
import { EditorBlock } from "./EditorBlock";

const defaultValue: { [key in ContentName]: () => ArticleContent } = {
  [ContentName.Section]: () => ({
    id: Math.random().toString(36).substring(2, 9),
    type: ContentName.Section,
    title: "",
    content: [],
  }),
  [ContentName.Paragraph]: () => ({
    id: Math.random().toString(36).substring(2, 9),
    type: ContentName.Paragraph,
    content: "",
  }),
  [ContentName.Image]: () => ({
    id: Math.random().toString(36).substring(2, 9),
    type: ContentName.Image,
    src: "",
    caption: "",
  }),
  [ContentName.List]: () => ({
    id: Math.random().toString(36).substring(2, 9),
    type: ContentName.List,
    symbol: "•",
    content: [],
  }),
};

interface ContentListInputProps {
  store: GenericItemTreeStore<ArticleTreeItemData>;
}

const isFolder = (node: GenericFlattenItemTreeNode<ArticleTreeItemData>) =>
  node.item?.type === ContentName.Section || node.item?.type === ContentName.List;

/** The blocks which hold others, at any depth. */
const foldersOf = (store: GenericItemTreeStore<ArticleTreeItemData>, id: string): string[] => {
  const node = store.getNode(id);
  if (!node) return [];
  return [...(isFolder(node) ? [id] : []), ...node.children.flatMap((c) => foldersOf(store, c))];
};

const ADD_BUTTONS = [
  { type: ContentName.Paragraph, icon: "✏️", label: "Add Paragraph" },
  { type: ContentName.Section, icon: "#", label: "Add Section" },
  { type: ContentName.Image, icon: "🖼️", label: "Add Image" },
  { type: ContentName.List, icon: "•", label: "Add List" },
];

export function ContentListInput({ store }: ContentListInputProps) {
  const tree = useGenericTree(store, {
    getItemName: (node) => {
      if (node.item?.type === ContentName.Section) {
        return node.item.title || "";
      }
      return node.name;
    },
    isItemFolder: isFolder,
    initialExpandedItems: () => foldersOf(store, store.root.id),
  });

  const editorRef = useRef<HTMLDivElement>(null);
  const addedRef = useRef<string | null>(null);

  // Go to the block which was just added, once it is drawn
  useEffect(() => {
    if (!addedRef.current) return;

    const blocks = editorRef.current?.querySelectorAll<HTMLElement>("[data-item-id]") ?? [];
    const block = [...blocks].find(({ dataset }) => dataset.itemId === addedRef.current);
    if (!block) return;

    addedRef.current = null;
    (block.querySelector("textarea") ?? block).focus({ preventScroll: true });
    block.scrollIntoView({ block: "nearest" });
  });

  /** Add a block to the end of the parent, or below one of its blocks. */
  const addBlock = (type: ContentName, parentId = store.root.id, belowId?: string) => {
    const { id, ...rest } = defaultValue[type]();
    store.addNode({ id, name: type, item: rest as ArticleTreeItemData, children: [] }, parentId);

    if (belowId) {
      const siblings = store.getNode(parentId)!.children.filter((other) => other !== id);
      siblings.splice(siblings.indexOf(belowId) + 1, 0, id);
      store.updateChildren(parentId, siblings);
    }

    if (parentId !== store.root.id) tree.getItemInstance(parentId).expand();
    if (isFolder(store.getNode(id)!)) tree.getItemInstance(id).expand();
    addedRef.current = id;
  };

  const handleDeleteBlock = (nodeId: string) => {
    store.deleteNode(nodeId);
  };

  const handleMoveUp = (nodeId: string) => {
    const node = store.getNode(nodeId);
    if (!node) return;
    const parentId = node.parent || "root";
    const parentNode = store.getNode(parentId);
    if (!parentNode) return;
    const children = [...parentNode.children];
    const index = children.indexOf(nodeId);
    if (index > 0) {
      [children[index], children[index - 1]] = [children[index - 1], children[index]];
      store.updateChildren(parentId, children);
    }
  };

  const handleMoveDown = (nodeId: string) => {
    const node = store.getNode(nodeId);
    if (!node) return;
    const parentId = node.parent || "root";
    const parentNode = store.getNode(parentId);
    if (!parentNode) return;
    const children = [...parentNode.children];
    const index = children.indexOf(nodeId);
    if (index !== -1 && index < children.length - 1) {
      [children[index], children[index + 1]] = [children[index + 1], children[index]];
      store.updateChildren(parentId, children);
    }
  };

  return (
    <div ref={editorRef} className="w-full">
      {/* Headless Tree Container */}
      <div {...tree.getContainerProps()} className="space-y-1 w-full focus:outline-none">
        {tree.getItems().map((node) => {
          const id = node.getId();
          const { posInSet, setSize } = node.getItemMeta();

          return (
            <ContextMenuWrapper
              key={id}
              menu={({ onClose }) => (
                <ArticleContextMenu
                  isFirst={posInSet === 0}
                  isLast={posInSet === setSize - 1}
                  onInsertBelow={(type) =>
                    addBlock(type, store.getNode(id)?.parent ?? undefined, id)
                  }
                  onInsertInside={node.isFolder() ? (type) => addBlock(type, id) : undefined}
                  onDelete={() => handleDeleteBlock(id)}
                  onMoveUp={() => handleMoveUp(id)}
                  onMoveDown={() => handleMoveDown(id)}
                  onClose={onClose}
                />
              )}
            >
              {(openMenu) => (
                <EditorBlock
                  node={node}
                  store={store}
                  onOpenMenu={openMenu}
                  onFill={() => addBlock(ContentName.Paragraph, id)}
                />
              )}
            </ContextMenuWrapper>
          );
        })}
      </div>

      {/* Quick Add Inline Toolbar */}
      <div className="flex flex-wrap items-center justify-center gap-2 pt-6 pb-4 select-none">
        {ADD_BUTTONS.map(({ type, icon, label }) => (
          <button
            key={type}
            type="button"
            onClick={() => addBlock(type)}
            className="flex items-center gap-1 py-1.5 px-3.5 pointer-coarse:min-h-11 bg-well hover:bg-accent/10 hover:text-accent-link text-sm text-muted rounded-lg border border-border transition-colors cursor-pointer"
          >
            <span>{icon}</span> {label}
          </button>
        ))}
      </div>
    </div>
  );
}

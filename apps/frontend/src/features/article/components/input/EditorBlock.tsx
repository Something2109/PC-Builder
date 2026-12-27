"use client";

import type { ArticleTreeItemData } from "../../utils/articleTreeMapper";
import type { GenericTreeStore, GenericFlattenItemTreeNode } from "@/utils/tree";
import type { ItemInstance } from "@headless-tree/core";

import {
  Content as ArticleContent,
  ContentName,
  Paragraph,
  Section,
  List,
  Image,
} from "@pc-builder/shared/article";
import React, { memo, useMemo, useSyncExternalStore } from "react";

import { ImageInput } from "./ImageInput";
import { ListInput } from "./ListInput";
import { ParagraphInput } from "./ParagraphInput";
import { SectionInput } from "./SectionInput";

interface EditorBlockProps {
  node: ItemInstance<GenericFlattenItemTreeNode<ArticleTreeItemData>>;
  store: GenericTreeStore<ArticleTreeItemData>;
}

/**
 * The input of a block. It follows the item of its own node, and is not drawn again when the
 * blocks around it change: that would draw every text of the article.
 */
const BlockInput = memo(function BlockInput({
  id,
  store,
}: {
  id: string;
  store: GenericTreeStore<ArticleTreeItemData>;
}) {
  const [subscribe, getSnapshot] = useMemo(() => store.subscribeNode(id), [store, id]);
  const item = useSyncExternalStore(subscribe, getSnapshot);

  if (!item) return null;

  const handleUpdateParagraph = (val: string) => {
    store.setNodeItem(id, {
      type: ContentName.Paragraph,
      content: val,
    });
  };

  const handleUpdateSectionTitle = (val: string) => {
    store.setNodeItem(id, {
      type: ContentName.Section,
      title: val,
    });
  };

  const handleUpdateListSymbol = (val: string) => {
    store.setNodeItem(id, {
      type: ContentName.List,
      symbol: val,
    });
  };

  const handleUpdateImage = (val: { src: string; caption: string }) => {
    store.setNodeItem(id, {
      type: ContentName.Image,
      ...val,
      // The description is of that picture, not of the next one
      ...(item.type === ContentName.Image && item.src === val.src && item.alt
        ? { alt: item.alt }
        : {}),
    });
  };

  // Re-assemble a dummy Content object to pass to block input renderers
  const contentObject = {
    id,
    ...item,
    ...(item.type === ContentName.Section || item.type === ContentName.List ? { content: [] } : {}),
  } as ArticleContent;

  return (
    <>
      {item.type === ContentName.Paragraph && (
        <ParagraphInput content={contentObject as Paragraph} onChange={handleUpdateParagraph} />
      )}

      {item.type === ContentName.Section && (
        <SectionInput content={contentObject as Section} onChangeTitle={handleUpdateSectionTitle} />
      )}

      {item.type === ContentName.List && (
        <ListInput content={contentObject as List} onChangeSymbol={handleUpdateListSymbol} />
      )}

      {item.type === ContentName.Image && (
        <ImageInput content={contentObject as Image} onChange={handleUpdateImage} />
      )}
    </>
  );
});

/**
 * EditorBlock component renders a single node (paragraph, section heading, image, list) in the article editor canvas.
 * It is drawn at each change of the structure, the focus or the drag, unlike its {@link BlockInput}.
 *
 * @param props - The props containing the node instance and the tree store.
 */
export function EditorBlock({ node, store }: EditorBlockProps) {
  const level = node.getItemMeta().level;
  const isDragging =
    node
      .getTree()
      .getState()
      .dnd?.draggedItems?.some((dragItem) => dragItem.getId() === node.getId()) || false;
  const isTargetAbove = node.isDragTargetAbove?.() || false;
  const isTargetBelow = node.isDragTargetBelow?.() || false;
  const isOver = node.isDraggingOver?.() || false;

  if (!store.getNode(node.getId())) return null;

  return (
    <div
      {...node.getProps()}
      style={{
        opacity: isDragging ? 0.4 : undefined,
      }}
      className="relative w-full focus:outline-none"
    >
      {/* Visual Guidelines for Nested Items */}
      {Array.from({ length: level }).map((_, i) => (
        <div
          key={i}
          className="absolute border-l-2 border-dashed border-border"
          style={{
            left: `${(i + 1) * 32 - 16}px`,
            top: 0,
            bottom: 0,
          }}
        />
      ))}

      {/* Inner Content Block */}
      <div
        style={{
          marginLeft: `${level * 32}px`,
        }}
        className={mergeClass(
          "relative group/block flex items-center gap-2 py-2 px-2 hover:bg-well rounded-xl transition-all border border-transparent focus:outline-none focus:border-accent/30",
          isOver && "bg-accent/5",
          isTargetAbove && "border-t-2 border-t-accent",
          isTargetBelow && "border-b-2 border-b-accent"
        )}
      >
        {/* Drag handle appearing on the left when hovering */}
        <div className="absolute top-1/2 left-1 -translate-y-1/2 opacity-0 group-hover/block:opacity-100 transition-opacity duration-150 z-10 select-none flex items-center gap-1">
          {node.isFolder() ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (node.isExpanded()) {
                  node.collapse();
                } else {
                  node.expand();
                }
              }}
              className="p-1 hover:bg-well rounded text-muted focus:outline-none"
              title={node.isExpanded() ? "Collapse" : "Expand"}
            >
              <svg
                className={mergeClass(
                  "w-3.5 h-3.5 transition-transform duration-200",
                  node.isExpanded() ? "rotate-90" : ""
                )}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.5}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          ) : (
            <div className="w-5.5" />
          )}

          <button
            type="button"
            {...node.getDragHandleProps()}
            className="p-1 hover:bg-well rounded-lg text-muted cursor-grab active:cursor-grabbing touch-none focus:outline-none"
            title="Drag to Reorder"
          >
            {/* Grabber/dots icon */}
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
              <path d="M8.5 7a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm5 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm-5 6a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm5 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm-5 6a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm5 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z" />
            </svg>
          </button>
        </div>

        {/* Specific Block Input Type Renderers with pl-15 offset for drag handle */}
        <div className="w-full pl-15">
          <BlockInput id={node.getId()} store={store} />
        </div>
      </div>
    </div>
  );
}

// Simple local fallback for mergeClass to avoid build issues if it cannot be found
function mergeClass(...classes: unknown[]) {
  return classes.filter(Boolean).join(" ");
}

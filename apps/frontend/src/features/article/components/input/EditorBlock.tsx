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

import { useTouchDrag } from "@/hooks/useTouchDrag";

import { ImageInput } from "./ImageInput";
import { ListInput } from "./ListInput";
import { ParagraphInput } from "./ParagraphInput";
import { SectionInput } from "./SectionInput";

interface EditorBlockProps {
  node: ItemInstance<GenericFlattenItemTreeNode<ArticleTreeItemData>>;
  store: GenericTreeStore<ArticleTreeItemData>;
  onOpenMenu: (at: { x: number; y: number }) => void;
  /** Write the first text of a block which holds others. */
  onFill: () => void;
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
export function EditorBlock({ node, store, onOpenMenu, onFill }: EditorBlockProps) {
  const level = node.getItemMeta().level;
  const isDragging =
    node
      .getTree()
      .getState()
      .dnd?.draggedItems?.some((dragItem) => dragItem.getId() === node.getId()) || false;
  const isTargetAbove = node.isDragTargetAbove?.() || false;
  const isTargetBelow = node.isDragTargetBelow?.() || false;
  const isOver = node.isDraggingOver?.() || false;

  const handleProps = useTouchDrag(node, (handle) => {
    const { left, bottom } = handle.getBoundingClientRect();
    onOpenMenu({ x: left, y: bottom + 4 });
  });

  const stored = store.getNode(node.getId());
  if (!stored) return null;

  const isExpanded = node.isFolder() && node.isExpanded();
  // A finger needs the width more than the indentation. See INDENT.
  const indent = {
    "--level": level,
    // The title of a section has a space above it
    "--control-top": stored.item?.type === ContentName.Section ? "1rem" : 0,
  } as React.CSSProperties;

  return (
    <div
      {...node.getProps()}
      // The library also opens and closes the item, which hides what is being written
      onClick={() => node.setFocused()}
      data-item-id={node.getId()}
      style={{ ...indent, opacity: isDragging ? 0.4 : undefined }}
      className={mergeClass(INDENT, "relative w-full scroll-mt-24 scroll-mb-28 focus:outline-none")}
    >
      {/* Visual Guidelines for Nested Items */}
      {Array.from({ length: level }).map((_, i) => (
        <div
          key={i}
          className="absolute inset-y-0 border-l-2 border-dashed border-border"
          style={{ left: `calc(var(--indent) * ${i + 0.5})` }}
        />
      ))}

      {/* Inner Content Block */}
      <div
        className={mergeClass(
          "relative group/block ml-[calc(var(--level)*var(--indent))] flex items-center gap-2 py-2 px-2 pointer-coarse:px-0 hover:bg-well rounded-xl transition-all border border-transparent focus:outline-none focus:border-accent/30",
          isOver && "bg-accent/5",
          isTargetAbove && "border-t-2 border-t-accent",
          isTargetBelow && "border-b-2 border-b-accent"
        )}
      >
        {/* Shown on hover, or always where there is no hover */}
        <button
          type="button"
          {...handleProps}
          className={mergeClass(
            CONTROL,
            "left-7.5 pointer-coarse:left-0 pointer-coarse:w-8 cursor-grab active:cursor-grabbing touch-none select-none [-webkit-touch-callout:none]"
          )}
          aria-label="Move or change"
          title="Drag to move, click to change"
        >
          {/* Grabber/dots icon */}
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
            <path d="M8.5 7a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm5 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm-5 6a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm5 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm-5 6a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm5 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z" />
          </svg>
        </button>

        {node.isFolder() && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (isExpanded) node.collapse();
              else node.expand();
            }}
            className={mergeClass(
              CONTROL,
              "left-1 pointer-coarse:left-auto pointer-coarse:right-0 pointer-coarse:w-11"
            )}
            title={isExpanded ? "Collapse" : "Expand"}
          >
            <svg
              className={mergeClass(
                "w-3.5 h-3.5 transition-transform duration-200",
                isExpanded && "rotate-90"
              )}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2.5}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        )}

        {/* The input of the block, beside its controls */}
        <div
          className={mergeClass(
            "w-full min-w-0 pl-15 pointer-coarse:pl-9",
            node.isFolder() && "pointer-coarse:pr-11"
          )}
        >
          <BlockInput id={node.getId()} store={store} />

          {isExpanded && stored.children.length === 0 && (
            <button
              type="button"
              onClick={onFill}
              className="mt-2 px-3 py-1.5 pointer-coarse:min-h-11 text-sm text-muted border border-dashed border-border rounded-lg hover:bg-well hover:text-text transition-colors"
            >
              Write here
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

const INDENT = "[--indent:32px] pointer-coarse:[--indent:18px]";

const CONTROL =
  "absolute top-1/2 -translate-y-1/2 pointer-coarse:top-(--control-top) pointer-coarse:translate-y-0 z-10 flex items-center justify-center w-6 h-6 pointer-coarse:h-11 rounded-lg text-muted hover:bg-well opacity-0 group-hover/block:opacity-100 group-focus-within/block:opacity-100 pointer-coarse:opacity-100 transition-opacity duration-150";

// Simple local fallback for mergeClass to avoid build issues if it cannot be found
function mergeClass(...classes: unknown[]) {
  return classes.filter(Boolean).join(" ");
}

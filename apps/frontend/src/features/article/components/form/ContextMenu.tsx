"use client";

import { ContentName } from "@pc-builder/shared/article";
import React from "react";

import { ContextMenuItem, ContextMenuSeparator } from "../../../../components/ui/ContextMenu";

interface BlockContextMenuProps {
  isFirst: boolean;
  isLast: boolean;
  onInsertBelow: (type: ContentName) => void;
  /** Only for the blocks which hold others. */
  onInsertInside?: (type: ContentName) => void;
  onDelete: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onClose: () => void;
}

const BLOCKS = [
  { type: ContentName.Paragraph, icon: "✏️", label: "Paragraph" },
  { type: ContentName.Section, icon: "#", label: "Section Heading" },
  { type: ContentName.List, icon: "•", label: "Bullet List" },
  { type: ContentName.Image, icon: "🖼️", label: "Image Block" },
];

function AddBlock({ label, onAdd }: { label: string; onAdd: (type: ContentName) => void }) {
  return (
    <div role="group" aria-label={label}>
      <div className="px-3 py-1 text-xs font-bold text-muted select-none">{label}</div>
      {/* Two columns for fingers: the items are taller, and the whole menu has to fit */}
      <div className="pointer-coarse:grid pointer-coarse:grid-cols-2">
        {BLOCKS.map(({ type, icon, label }) => (
          <ContextMenuItem key={type} onClick={() => onAdd(type)}>
            <span>{icon}</span> {label}
          </ContextMenuItem>
        ))}
      </div>
    </div>
  );
}

export function ArticleContextMenu({
  isFirst,
  isLast,
  onInsertBelow,
  onInsertInside,
  onDelete,
  onMoveUp,
  onMoveDown,
  onClose,
}: BlockContextMenuProps) {
  const add = (insert: (type: ContentName) => void) => (type: ContentName) => {
    insert(type);
    onClose();
  };

  return (
    <>
      {onInsertInside && (
        <>
          <AddBlock label="Add Inside" onAdd={add(onInsertInside)} />
          <ContextMenuSeparator />
        </>
      )}
      <AddBlock label="Add Below" onAdd={add(onInsertBelow)} />
      <ContextMenuSeparator />
      <div className="px-3 py-1 text-xs font-bold text-muted select-none">Block Actions</div>
      <ContextMenuItem
        disabled={isFirst}
        onClick={() => {
          onMoveUp();
          onClose();
        }}
      >
        <span>↑</span> Move Up
      </ContextMenuItem>
      <ContextMenuItem
        disabled={isLast}
        onClick={() => {
          onMoveDown();
          onClose();
        }}
      >
        <span>↓</span> Move Down
      </ContextMenuItem>
      <ContextMenuSeparator />
      <ContextMenuItem
        onClick={() => {
          onDelete();
          onClose();
        }}
        className="text-danger hover:bg-danger/10 font-semibold"
      >
        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
          />
        </svg>
        Delete Block
      </ContextMenuItem>
    </>
  );
}

"use client";

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";

// Helper for conditional classes
function mergeClass(...classes: unknown[]) {
  return classes.filter(Boolean).join(" ");
}

/** The space kept between the menu and the edges of the window, in pixels. */
const MARGIN = 8;

export interface ContextMenuProps {
  x: number;
  y: number;
  onClose: () => void;
  children: React.ReactNode;
}

export function ContextMenu({ x, y, onClose, children }: ContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  // Keep the whole menu in the window
  useLayoutEffect(() => {
    const menu = menuRef.current;
    if (!menu) return;

    const { width, height } = menu.getBoundingClientRect();
    menu.style.left = `${Math.max(MARGIN, Math.min(x, window.innerWidth - width - MARGIN))}px`;
    menu.style.top = `${Math.max(MARGIN, Math.min(y, window.innerHeight - height - MARGIN))}px`;
  }, [x, y]);

  // Close menu on click outside or escape key
  useEffect(() => {
    const handleClickOutside = (event: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("pointerdown", handleClickOutside, true);
    document.addEventListener("keydown", handleKeyDown, true);
    return () => {
      document.removeEventListener("pointerdown", handleClickOutside, true);
      document.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [onClose]);

  return (
    <div
      ref={menuRef}
      style={{ top: y, left: x }}
      className="fixed bg-card/90 backdrop-blur-md border border-border rounded-xl shadow-2xl p-1.5 z-55 min-w-40 max-h-[calc(100dvh-16px)] overflow-y-auto overscroll-contain flex flex-col font-sans select-none animate-in fade-in zoom-in-95 duration-100 focus:outline-none"
    >
      {children}
    </div>
  );
}

export interface ContextMenuItemProps {
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
  disabled?: boolean;
}

export function ContextMenuItem({
  onClick,
  children,
  className,
  disabled = false,
}: ContextMenuItemProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={mergeClass(
        "w-full shrink-0 text-left px-3 py-1.5 pointer-coarse:min-h-11 text-sm text-text hover:bg-well rounded-lg flex items-center gap-2 cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none",
        className
      )}
    >
      {children}
    </button>
  );
}

export function ContextMenuSeparator() {
  return <div className="h-px bg-well my-1 mx-1" />;
}

type Position = { x: number; y: number };

export interface ContextMenuWrapperProps {
  menu: (props: { onClose: () => void }) => React.ReactNode;
  /** Given as a function, it can open the menu too: there is no right click by touch. */
  children: React.ReactNode | ((open: (at: Position) => void) => React.ReactNode);
  className?: string;
  style?: React.CSSProperties;
}

/** For the browsers which do not tell what opened the menu. */
const isTouchFirst = () => window.matchMedia?.("(pointer: coarse)").matches ?? false;

export function ContextMenuWrapper({ menu, children, className, style }: ContextMenuWrapperProps) {
  const [position, setPosition] = useState<Position | null>(null);

  const handleContextMenu = (e: React.MouseEvent) => {
    // A long touch on a text is how it is selected, copied and pasted
    const { pointerType } = e.nativeEvent as PointerEvent;
    const isTouch = pointerType ? pointerType !== "mouse" : isTouchFirst();
    if (isTouch && (e.target as Element).closest("input, textarea")) return;

    e.preventDefault();
    e.stopPropagation();
    setPosition({ x: e.clientX, y: e.clientY });
  };

  const handleClose = () => {
    setPosition(null);
  };

  return (
    <div onContextMenu={handleContextMenu} className={className} style={style}>
      {typeof children === "function" ? children(setPosition) : children}
      {position && (
        <ContextMenu x={position.x} y={position.y} onClose={handleClose}>
          {menu({ onClose: handleClose })}
        </ContextMenu>
      )}
    </div>
  );
}

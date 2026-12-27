import type { DndDataRef, ItemInstance } from "@headless-tree/core";

import { type MouseEvent, type PointerEvent, useEffect, useRef } from "react";

/** How far a finger goes before it drags, in pixels: a tap is never quite still. */
const THRESHOLD = 8;
/** How near to the top or the bottom of the window the page scrolls, and by how much a frame. */
const EDGE = 120;
const SCROLL = 10;

interface Drag {
  start: { x: number; y: number } | null;
  point: { x: number; y: number };
  /** The item under the finger, or the last one which was. */
  over: string | null;
  moved: boolean;
  frame: number;
}

/**
 * The props of the handle which drags an item of a tree, by mouse and by touch.
 *
 * The library uses the drag and drop of HTML, which a finger does not start in every browser.
 * So the moves of a finger are given to the same handlers of the library.
 * Each item needs its id in `data-item-id`, and the handle needs `touch-action: none`.
 *
 * @param node - The item of the handle.
 * @param onTap - Called when the handle is pressed without a drag.
 */
export function useTouchDrag<T>(node: ItemInstance<T>, onTap: (handle: HTMLElement) => void) {
  const drag = useRef<Drag>({
    ...{ start: null, point: { x: 0, y: 0 }, over: null, moved: false, frame: 0 },
  });
  useEffect(() => {
    const { current } = drag;
    return () => cancelAnimationFrame(current.frame);
  }, []);

  const tree = node.getTree();

  /** What the handlers of the library read of a DragEvent. */
  const dragEvent = () => ({
    clientX: drag.current.point.x,
    clientY: drag.current.point.y,
    dataTransfer: null,
    preventDefault: () => {},
    stopPropagation: () => {},
  });

  const dragOver = () => {
    const { x, y } = drag.current.point;
    const element = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-item-id]");
    if (!element || !tree.getElement()?.contains(element)) return;

    drag.current.over = element.dataset.itemId!;
    tree.getItemInstance(drag.current.over).getProps().onDragOver(dragEvent());
  };

  const scrollAtEdge = () => {
    const { y } = drag.current.point;
    const step = y < EDGE ? -SCROLL : y > window.innerHeight - EDGE ? SCROLL : 0;
    if (step) {
      window.scrollBy(0, step);
      dragOver();
    }
    drag.current.frame = requestAnimationFrame(scrollAtEdge);
  };

  const stop = () => {
    cancelAnimationFrame(drag.current.frame);
    drag.current.start = null;
  };

  const cancel = () => {
    if (!drag.current.start) return;
    stop();
    if (!drag.current.moved) return;

    tree.applySubStateUpdate("dnd", null);
    // Else the library takes the same place for one it has already handled
    tree.getDataRef<DndDataRef>().current.lastDragCode = undefined;
  };

  return {
    ...node.getDragHandleProps(),

    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      const isMouse = e.pointerType === "mouse";
      // A long touch on a draggable element starts the drag of the browser, which ends this one
      e.currentTarget.draggable = isMouse;
      drag.current.moved = false;
      if (isMouse || !e.isPrimary) return;

      e.currentTarget.setPointerCapture(e.pointerId);
      drag.current.start = drag.current.point = { x: e.clientX, y: e.clientY };
      drag.current.over = null;
    },

    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      const { start, moved } = drag.current;
      if (!start || !e.isPrimary) return;

      drag.current.point = { x: e.clientX, y: e.clientY };
      if (!moved) {
        if (Math.hypot(e.clientX - start.x, e.clientY - start.y) < THRESHOLD) return;

        drag.current.moved = true;
        node.getDragHandleProps().onDragStart(dragEvent());
        drag.current.frame = requestAnimationFrame(scrollAtEdge);
      }
      dragOver();
    },

    onPointerUp: () => {
      const { start, moved, over } = drag.current;
      if (!start) return;
      if (!moved || !over) return cancel();

      stop();
      tree.getItemInstance(over).getProps().onDrop(dragEvent());
    },

    onPointerCancel: cancel,

    onClick: (e: MouseEvent<HTMLElement>) => {
      // The browser also clicks the handle at the end of a drag
      if (!drag.current.moved) onTap(e.currentTarget);
    },

    // A long touch would open the menu under the finger: a tap opens it
    onContextMenu: (e: MouseEvent<HTMLElement>) => {
      if (drag.current.start) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
  };
}

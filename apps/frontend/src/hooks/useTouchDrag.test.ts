import type { ItemInstance } from "@headless-tree/core";
import type { MouseEvent, PointerEvent } from "react";

import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useTouchDrag } from "./useTouchDrag";

function createTreeHarness() {
  const container = document.createElement("div");
  const itemA = document.createElement("div");
  itemA.dataset.itemId = "a";
  const itemB = document.createElement("div");
  itemB.dataset.itemId = "b";
  container.append(itemA, itemB);
  document.body.appendChild(container);

  const onDragStart = vi.fn();
  const onDragOver = vi.fn();
  const onDrop = vi.fn();
  const applySubStateUpdate = vi.fn();
  const dataRef = { current: { lastDragCode: "prev" as string | undefined } };

  const tree = {
    getElement: () => container,
    getItemInstance: (id: string) => ({
      getProps: () => ({
        onDragOver: (e: unknown) => onDragOver(id, e),
        onDrop: (e: unknown) => onDrop(id, e),
      }),
    }),
    applySubStateUpdate,
    getDataRef: () => dataRef,
  };

  const node = {
    getTree: () => tree,
    getDragHandleProps: () => ({
      draggable: true,
      onDragStart,
    }),
  } as unknown as ItemInstance<unknown>;

  return {
    container,
    itemA,
    itemB,
    node,
    onDragStart,
    onDragOver,
    onDrop,
    applySubStateUpdate,
    dataRef,
  };
}

function makeHandle() {
  const el = document.createElement("button");
  const setPointerCapture = vi.fn();
  el.setPointerCapture = setPointerCapture;
  return { el, setPointerCapture };
}

const pointerEvent = (
  el: HTMLElement,
  overrides: Partial<{
    pointerType: string;
    isPrimary: boolean;
    pointerId: number;
    clientX: number;
    clientY: number;
  }> = {}
) =>
  ({
    currentTarget: el,
    pointerType: "touch",
    isPrimary: true,
    pointerId: 1,
    clientX: 100,
    clientY: 200,
    ...overrides,
  }) as unknown as PointerEvent<HTMLElement>;

describe("useTouchDrag", () => {
  let originalElementFromPoint: typeof document.elementFromPoint | undefined;
  let rafCallback: FrameRequestCallback | null = null;
  let rafId = 0;

  beforeEach(() => {
    originalElementFromPoint = document.elementFromPoint;
    rafCallback = null;
    rafId = 0;
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      rafCallback = cb;
      return ++rafId;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});
    vi.spyOn(window, "scrollBy").mockImplementation(() => {});
  });

  afterEach(() => {
    if (originalElementFromPoint) {
      document.elementFromPoint = originalElementFromPoint;
    } else {
      delete (document as { elementFromPoint?: unknown }).elementFromPoint;
    }
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  it("keeps native draggable for mouse pointers and does not capture", () => {
    const { node, onDragStart } = createTreeHarness();
    const onTap = vi.fn();
    const { result } = renderHook(() => useTouchDrag(node, onTap));
    const { el, setPointerCapture } = makeHandle();

    act(() => {
      result.current.onPointerDown(pointerEvent(el, { pointerType: "mouse" }));
      result.current.onPointerMove(pointerEvent(el, { pointerType: "mouse", clientX: 200 }));
    });

    expect(el.draggable).toBe(true);
    expect(setPointerCapture).not.toHaveBeenCalled();
    expect(onDragStart).not.toHaveBeenCalled();
  });

  it("treats a small touch move as a tap and calls onTap on click", () => {
    const { node, onDragStart, applySubStateUpdate } = createTreeHarness();
    const onTap = vi.fn();
    const { result } = renderHook(() => useTouchDrag(node, onTap));
    const { el, setPointerCapture } = makeHandle();

    act(() => {
      result.current.onPointerDown(pointerEvent(el, { clientX: 100, clientY: 200 }));
      result.current.onPointerMove(pointerEvent(el, { clientX: 104, clientY: 204 }));
      result.current.onPointerUp();
      result.current.onClick({ currentTarget: el } as unknown as MouseEvent<HTMLElement>);
    });

    expect(el.draggable).toBe(false);
    expect(setPointerCapture).toHaveBeenCalledWith(1);
    expect(onDragStart).not.toHaveBeenCalled();
    expect(applySubStateUpdate).not.toHaveBeenCalled();
    expect(onTap).toHaveBeenCalledWith(el);
  });

  it("starts dragging past the threshold, forwards dragOver/drop, and suppresses click", () => {
    const { node, itemB, onDragStart, onDragOver, onDrop } = createTreeHarness();
    document.elementFromPoint = vi.fn(() => itemB);
    const onTap = vi.fn();
    const { result } = renderHook(() => useTouchDrag(node, onTap));
    const { el } = makeHandle();

    act(() => {
      result.current.onPointerDown(pointerEvent(el, { clientX: 100, clientY: 200 }));
      result.current.onPointerMove(pointerEvent(el, { clientX: 100, clientY: 220 }));
      result.current.onPointerUp();
      result.current.onClick({ currentTarget: el } as unknown as MouseEvent<HTMLElement>);
    });

    expect(onDragStart).toHaveBeenCalledTimes(1);
    expect(onDragOver).toHaveBeenCalledWith(
      "b",
      expect.objectContaining({ clientX: 100, clientY: 220, dataTransfer: null })
    );
    expect(onDrop).toHaveBeenCalledWith(
      "b",
      expect.objectContaining({ clientX: 100, clientY: 220 })
    );
    expect(onTap).not.toHaveBeenCalled();
  });

  it("ignores elements outside the tree and cancels a moved drag without a target", () => {
    const { node, applySubStateUpdate, dataRef } = createTreeHarness();
    const outside = document.createElement("div");
    outside.dataset.itemId = "external";
    document.body.appendChild(outside);
    document.elementFromPoint = vi.fn(() => outside);

    const { result } = renderHook(() => useTouchDrag(node, vi.fn()));
    const { el } = makeHandle();

    act(() => {
      result.current.onPointerDown(pointerEvent(el, { clientX: 100, clientY: 200 }));
      result.current.onPointerMove(pointerEvent(el, { clientX: 100, clientY: 220 }));
      result.current.onPointerUp();
    });

    expect(applySubStateUpdate).toHaveBeenCalledWith("dnd", null);
    expect(dataRef.current.lastDragCode).toBeUndefined();
  });

  it("cancels an active drag on pointercancel and suppresses context menu while touching", () => {
    const { node, itemA, applySubStateUpdate, dataRef } = createTreeHarness();
    document.elementFromPoint = vi.fn(() => itemA);
    const { result } = renderHook(() => useTouchDrag(node, vi.fn()));
    const { el } = makeHandle();

    const preventDefault = vi.fn();
    const stopPropagation = vi.fn();

    act(() => {
      result.current.onPointerDown(pointerEvent(el, { clientX: 100, clientY: 200 }));
      result.current.onContextMenu({
        preventDefault,
        stopPropagation,
      } as unknown as MouseEvent<HTMLElement>);
      result.current.onPointerMove(pointerEvent(el, { clientX: 100, clientY: 220 }));
      result.current.onPointerCancel();
    });

    expect(preventDefault).toHaveBeenCalled();
    expect(stopPropagation).toHaveBeenCalled();
    expect(applySubStateUpdate).toHaveBeenCalledWith("dnd", null);
    expect(dataRef.current.lastDragCode).toBeUndefined();
  });

  it("scrolls near the viewport edges and cancels the animation frame on unmount", () => {
    const { node, itemA } = createTreeHarness();
    document.elementFromPoint = vi.fn(() => itemA);
    const { result, unmount } = renderHook(() => useTouchDrag(node, vi.fn()));
    const { el } = makeHandle();

    act(() => {
      result.current.onPointerDown(pointerEvent(el, { clientX: 100, clientY: 200 }));
      result.current.onPointerMove(pointerEvent(el, { clientX: 100, clientY: 50 }));
      rafCallback?.(0);
    });

    expect(window.scrollBy).toHaveBeenCalledWith(0, -10);

    unmount();
    expect(window.cancelAnimationFrame).toHaveBeenCalled();
  });
});

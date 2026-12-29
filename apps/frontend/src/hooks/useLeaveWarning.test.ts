import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useLeaveWarning } from "./useLeaveWarning";

describe("useLeaveWarning", () => {
  let confirmSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(false);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = "";
  });

  const addLink = (href: string, target?: string) => {
    const link = document.createElement("a");
    link.href = href;
    if (target) link.target = target;
    document.body.appendChild(link);
    return link;
  };

  it("lets the user leave without asking when there are no changes", () => {
    const { result } = renderHook(() => useLeaveWarning(() => false));

    expect(result.current()).toBe(true);
    expect(confirmSpy).not.toHaveBeenCalled();

    const unload = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(unload);
    expect(unload.defaultPrevented).toBe(false);

    const link = addLink("/part/cpu");
    const click = new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 });
    link.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(false);
    expect(confirmSpy).not.toHaveBeenCalled();
  });

  it("asks via canLeave and follows the user's choice", () => {
    const { result } = renderHook(() => useLeaveWarning(() => true));

    expect(result.current()).toBe(false);
    confirmSpy.mockReturnValueOnce(true);
    expect(result.current()).toBe(true);
    expect(confirmSpy).toHaveBeenCalledTimes(2);
  });

  it("blocks beforeunload when there are changes", () => {
    renderHook(() => useLeaveWarning(() => true));

    const unload = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(unload);

    expect(unload.defaultPrevented).toBe(true);
  });

  it("cancels same-origin left clicks when the user declines leaving", () => {
    renderHook(() => useLeaveWarning(() => true));
    const link = addLink(`${location.origin}/part/cpu`);
    const click = new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 });

    link.dispatchEvent(click);

    expect(confirmSpy).toHaveBeenCalledTimes(1);
    expect(click.defaultPrevented).toBe(true);
  });

  it("allows same-origin link clicks when the user confirms", () => {
    confirmSpy.mockReturnValue(true);
    renderHook(() => useLeaveWarning(() => true));
    const link = addLink(`${location.origin}/part/cpu`);
    const click = new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 });

    link.dispatchEvent(click);

    expect(confirmSpy).toHaveBeenCalledTimes(1);
    expect(click.defaultPrevented).toBe(false);
  });

  it("ignores external links, _blank links, and modified or non-left clicks", () => {
    renderHook(() => useLeaveWarning(() => true));
    const external = addLink("https://other.example/page");
    const newTab = addLink(`${location.origin}/part/cpu`, "_blank");
    const internal = addLink(`${location.origin}/part/cpu`);

    const events = [
      [external, new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 })],
      [newTab, new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 })],
      [internal, new MouseEvent("click", { bubbles: true, cancelable: true, button: 1 })],
      [
        internal,
        new MouseEvent("click", { bubbles: true, cancelable: true, button: 0, ctrlKey: true }),
      ],
      [
        internal,
        new MouseEvent("click", { bubbles: true, cancelable: true, button: 0, metaKey: true }),
      ],
      [
        internal,
        new MouseEvent("click", { bubbles: true, cancelable: true, button: 0, shiftKey: true }),
      ],
      [
        internal,
        new MouseEvent("click", { bubbles: true, cancelable: true, button: 0, altKey: true }),
      ],
    ] as const;

    for (const [el, event] of events) {
      el.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    }
    expect(confirmSpy).not.toHaveBeenCalled();
  });

  it("reads the latest isChanged callback and cleans up listeners on unmount", () => {
    let dirty = false;
    const { rerender, unmount } = renderHook(({ flag }) => useLeaveWarning(() => flag), {
      initialProps: { flag: dirty },
    });

    dirty = true;
    rerender({ flag: dirty });

    const before = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(before);
    expect(before.defaultPrevented).toBe(true);

    unmount();

    const after = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(after);
    expect(after.defaultPrevented).toBe(false);
  });
});

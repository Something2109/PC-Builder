import { useCallback, useEffect, useRef } from "react";

const MESSAGE = "Leave without saving? Your changes are only kept in this browser.";

/**
 * Ask before the page is closed, or left by one of its links, while there are changes to lose.
 * The back button of the browser cannot be stopped inside the site.
 *
 * @param isChanged - Whether there are changes. Only called when the user leaves.
 * @returns A function which asks too, for the buttons which leave. True when the user can go.
 */
export function useLeaveWarning(isChanged: () => boolean) {
  const changed = useRef(isChanged);
  useEffect(() => {
    changed.current = isChanged;
  });

  const canLeave = useCallback(() => !changed.current() || window.confirm(MESSAGE), []);

  useEffect(() => {
    const beforeUnload = (e: BeforeUnloadEvent) => {
      if (changed.current()) e.preventDefault();
    };
    const click = (e: MouseEvent) => {
      if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;

      const link = (e.target as Element).closest?.("a");
      if (!link?.href || link.target === "_blank" || link.origin !== location.origin) return;
      if (canLeave()) return;

      e.preventDefault();
      e.stopPropagation();
    };

    window.addEventListener("beforeunload", beforeUnload);
    // Before the router of the page gets it
    document.addEventListener("click", click, true);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", click, true);
    };
  }, [canLeave]);

  return canLeave;
}

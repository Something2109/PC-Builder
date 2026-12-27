export const SIDEBAR_STORAGE_KEY = "pc-builder:sidebar";

/** Below this width, the open sidebar leaves little room for the page. */
const WIDE_WINDOW = 1280;

const CHANGE_EVENT = "pc-builder:sidebar-change";

/**
 * Runs before the first paint, so the page never moves aside once it is shown:
 * the saved choice first, then the width of the window.
 */
export const sidebarScript = `(function () {
  var saved;
  try { saved = localStorage.getItem("${SIDEBAR_STORAGE_KEY}"); } catch (e) {}
  document.documentElement.dataset.sidebar =
    saved || (window.innerWidth < ${WIDE_WINDOW} ? "collapsed" : "expanded");
})();`;

/** The same as the script, for the pages which React draws from nothing, as the not found one. */
export function applySidebar() {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(SIDEBAR_STORAGE_KEY);
  } catch {}
  document.documentElement.dataset.sidebar =
    saved || (window.innerWidth < WIDE_WINDOW ? "collapsed" : "expanded");
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** Collapse or expand the sidebar, and remember the choice in this browser. */
export function setSidebarCollapsed(collapsed: boolean) {
  const value = collapsed ? "collapsed" : "expanded";
  document.documentElement.dataset.sidebar = value;
  try {
    localStorage.setItem(SIDEBAR_STORAGE_KEY, value);
  } catch {}
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export const isSidebarCollapsed = () => document.documentElement.dataset.sidebar === "collapsed";

export function subscribeSidebar(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => window.removeEventListener(CHANGE_EVENT, onChange);
}

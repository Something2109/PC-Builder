const START_EVENT = "pc-builder:navigation-start";

/** Tell that the router is going to another page. The listeners run before this returns. */
export function startNavigation() {
  window.dispatchEvent(new Event(START_EVENT));
}

export function subscribeNavigation(onStart: () => void) {
  window.addEventListener(START_EVENT, onStart);
  return () => window.removeEventListener(START_EVENT, onStart);
}

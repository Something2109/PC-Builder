import { useEffect, useState } from "react";

/**
 * Scroll the list around the option until it is seen. Not with scrollIntoView, which also scrolls
 * the page: a list which has just opened is at the end of it, until it gets its position.
 */
function showInList(option: HTMLElement) {
  let list = option.parentElement;
  while (list && !/auto|scroll/.test(getComputedStyle(list).overflowY)) list = list.parentElement;
  if (!list) return;

  const box = list.getBoundingClientRect();
  const { top, bottom } = option.getBoundingClientRect();
  if (top < box.top) list.scrollTop -= box.top - top;
  else if (bottom > box.bottom) list.scrollTop += bottom - box.bottom;
}

/**
 * The option the keyboard is on, in a list which never takes the focus.
 * The focused control points to it with aria-activedescendant.
 * @param listId The id of the list, which the ids of the options are made of.
 * @param count How many options there are now.
 */
export function useActiveOption(listId: string, count: number) {
  const [index, setIndex] = useState(-1);
  const active = index < count ? index : -1;
  const optionId = (i: number) => `${listId}-${i}`;
  const activeId = active >= 0 ? optionId(active) : undefined;

  useEffect(() => {
    const option = activeId && document.getElementById(activeId);
    if (option) showInList(option);
  }, [activeId]);

  /** Where the key moves to, or undefined when it does not move. It stops at both ends. */
  const target = (key: string) => {
    if (key === "ArrowDown") return Math.min(active + 1, count - 1);
    if (key === "ArrowUp") return Math.max(active - 1, 0);
    if (key === "Home") return 0;
    if (key === "End") return count - 1;
    return undefined;
  };

  return { active, activeId, optionId, setActive: setIndex, target };
}

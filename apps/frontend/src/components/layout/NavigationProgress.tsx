"use client";

import { useEffect, useOptimistic, useState } from "react";

import { useT } from "@/i18n/client";

import { subscribeNavigation } from "./navigationState";

/** A page which comes sooner changes without the bar, which would only flash. */
const DELAY = 150;

/**
 * A thin bar at the top while the next page loads. The current page stays until then.
 *
 * It is used in place of a `loading.tsx` for the whole site, with which the pages that are not
 * found would answer 200: the loading state is sent before the page knows it.
 */
export function NavigationProgress() {
  const t = useT("layout");
  // Next tells the start inside the transition of the router, and React takes this value back
  // when that transition ends: when the page is shown, or when another one takes its place.
  const [isPending, setIsPending] = useOptimistic(false);
  const [isSlow, setIsSlow] = useState(false);

  useEffect(() => subscribeNavigation(() => setIsPending(true)), [setIsPending]);

  useEffect(() => {
    if (!isPending) return;
    const timer = setTimeout(() => setIsSlow(true), DELAY);
    return () => {
      clearTimeout(timer);
      setIsSlow(false);
    };
  }, [isPending]);

  const isShown = isPending && isSlow;

  return (
    <>
      {isShown && (
        <div
          data-testid="navigation-progress"
          aria-hidden="true"
          className="navigation-progress pointer-events-none fixed inset-x-0 top-0 z-60 h-0.75 bg-accent-link"
        />
      )}
      <p role="status" className="sr-only">
        {isShown && t("loadingPage")}
      </p>
    </>
  );
}

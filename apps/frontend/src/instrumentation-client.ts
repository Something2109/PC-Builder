import { startNavigation } from "@/layout/navigationState";

/** Next calls this for every change of page: a link, `router.push`, or the back button. */
export function onRouterTransitionStart() {
  startNavigation();
}

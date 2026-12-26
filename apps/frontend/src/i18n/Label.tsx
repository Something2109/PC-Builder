"use client";

import { useLabels } from "./client";

/** The name of a product or of a specification, given in English. */
export function Label({ of }: Readonly<{ of: string }>) {
  return useLabels()(of);
}

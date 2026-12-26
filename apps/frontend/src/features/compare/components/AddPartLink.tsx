"use client";

import { Products } from "@pc-builder/shared/part";

import { PrimaryLink } from "@/ui/Button";

import { ComparedPart, useCompare } from "../hooks/useCompare";

/** Back to the list to choose more parts, with the ones of this page already chosen. */
export default function AddPartLink({
  product,
  parts,
  children,
}: {
  product: Products;
  parts: ComparedPart[];
  children: string;
}) {
  const { choose } = useCompare(product);

  return (
    <PrimaryLink
      href={`/part/${product}`}
      // Without a part here, the ones chosen before stay.
      onClick={() => parts.length > 0 && choose(parts)}
    >
      {children}
    </PrimaryLink>
  );
}

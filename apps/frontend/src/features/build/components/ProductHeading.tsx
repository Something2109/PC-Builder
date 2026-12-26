"use client";

import { Product, Products } from "@pc-builder/shared/part";
import Image from "next/image";

import { useLabels } from "@/i18n/client";

/** The icon and the name of a product, above its parts in a build. */
export function ProductHeading({ product }: { product: Products }) {
  const label = useLabels();

  return (
    <div className="flex items-center gap-3 mb-4">
      <div className="size-9 rounded-xl bg-accent/10 flex items-center justify-center">
        <Image
          src={`/images/icons/${product}.png`}
          alt=""
          width={20}
          height={20}
          className="dark:invert"
        />
      </div>
      <h3 className="text-lg font-bold tracking-tight text-text">
        {label(Product.Label[product])}
      </h3>
    </div>
  );
}

import { Product } from "@pc-builder/shared/part";

import { useLabels } from "@/i18n/client";

const isProduct = (code: string): code is Product.Name => Object.hasOwn(Product.Label, code);

/** The name of a product by its code. An unknown code is shown as it is. */
export function ProductName({ code }: { code: string }) {
  const label = useLabels();
  return isProduct(code) ? label(Product.Label[code]) : code;
}

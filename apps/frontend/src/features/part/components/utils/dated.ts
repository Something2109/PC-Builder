import { Products } from "@pc-builder/shared/part";

/** The products whose launch dates are known. The brands' pages do not give them for the others. */
export const DatedProducts = new Set<Products>([Products.CPU, Products.GPU]);

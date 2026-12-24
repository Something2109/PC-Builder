import Link from "next/link";
import { ComponentProps } from "react";

import { mergeClass } from "./mergeClass";

/** A raised card: the block every page is made of. */
export function Surface({ className, ...rest }: ComponentProps<"div">) {
  return <div className={mergeClass("surface p-6", className)} {...rest} />;
}

/** A raised card which opens a page. */
export function SurfaceLink({ className, ...rest }: ComponentProps<typeof Link>) {
  return <Link className={mergeClass("surface surface-link group p-6", className)} {...rest} />;
}

/** A quiet area inside a card. */
export function Well({ className, ...rest }: ComponentProps<"div">) {
  return <div className={mergeClass("well p-3 text-sm", className)} {...rest} />;
}

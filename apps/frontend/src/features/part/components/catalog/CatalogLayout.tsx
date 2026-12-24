import { ReactNode } from "react";

import PartList from "./PartList";

/** A page under the row of the part categories. */
export function CatalogLayout({ path, children }: Readonly<{ path: string; children: ReactNode }>) {
  return (
    <>
      <PartList path={path} />
      <section className="mt-6">{children}</section>
    </>
  );
}

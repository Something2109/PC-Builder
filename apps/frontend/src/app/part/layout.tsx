import React from "react";

import { CatalogLayout } from "@/features/part/components/catalog/CatalogLayout";

export default function ListLayout({ children }: { children: React.ReactNode }) {
  return <CatalogLayout path="part">{children}</CatalogLayout>;
}

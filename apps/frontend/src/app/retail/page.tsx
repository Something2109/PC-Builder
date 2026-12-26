import type { Metadata } from "next";

import { Roles } from "@pc-builder/shared/user";

import { AuthRole } from "@/features/auth";
import RetailImport from "@/features/crawler/components/retail/RetailImport";
import RetailReview from "@/features/crawler/components/retail/RetailReview";
import { PageHeader } from "@/layout/Page";

export const metadata: Metadata = {
  title: "Shop products",
};

export default function RetailPage() {
  return (
    <AuthRole roles={[Roles.ADMIN]}>
      <div className="w-full space-y-6">
        <PageHeader
          back={{ href: "/crawler", label: "Back to Crawler" }}
          title="Shop products"
          description="Choose the part of the catalog each shop sells, when the name leaves a doubt."
        />
        <RetailImport />
        <RetailReview />
      </div>
    </AuthRole>
  );
}

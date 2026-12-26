import type { Metadata } from "next";

import { Product } from "@pc-builder/shared/part";

import { brandHref, getBrands, sumKinds } from "@/features/brand/server";
import { getLabels, getT } from "@/i18n/server";
import { PageHeader } from "@/layout/Page";
import { SurfaceLink } from "@/ui/Surface";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT("brand");
  return {
    title: t("brands"),
    description: t("brandsText"),
    alternates: { canonical: "/brand" },
  };
}

export default async function BrandsPage() {
  const [t, label, brands] = await Promise.all([getT("brand"), getLabels(), getBrands()]);

  return (
    <div className="w-full space-y-8">
      <PageHeader title={t("brands")} description={t("brandsText")} />
      {brands.length === 0 && <p className="text-text/70">{t("noBrands")}</p>}

      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {brands.map(({ id, slug, name, kinds }) => {
          const { total, inStock } = sumKinds(kinds);
          return (
            <li key={id}>
              <SurfaceLink href={brandHref(slug)} className="flex h-full flex-col gap-2">
                <h2 className="text-xl font-bold group-hover:text-accent-link">{name}</h2>
                <p className="text-sm text-text/70">
                  {t("partCount", { count: total })} ·{" "}
                  {inStock ? t("inStockCount", { count: inStock }) : t("noneInStock")}
                </p>
                <p className="text-sm text-text/65">
                  {kinds.map(({ part }) => label(Product.Label[part])).join(", ")}
                </p>
              </SurfaceLink>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

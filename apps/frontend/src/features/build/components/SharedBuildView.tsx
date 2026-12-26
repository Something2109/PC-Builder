"use client";

import { SharedBuild } from "@pc-builder/shared/build/saved";
import Part from "@pc-builder/shared/part";

import SummaryTable from "@/features/part/components/summary/SummaryTable";
import BuildTotal from "@/features/retail/components/BuildTotal";
import { usePriceColumn } from "@/features/retail/components/priceColumn";
import { useOffers } from "@/features/retail/hooks/useOffers";
import { useT } from "@/i18n/client";
import { PageHeader } from "@/layout/Page";
import { PrimaryButton } from "@/ui/Button";
import { Surface } from "@/ui/Surface";

import { BuildProducts } from "../hooks/BuildContext";
import { useOpenBuild } from "../hooks/useSavedBuilds";
import { ProductHeading } from "./ProductHeading";

/** A build seen from its link. It can be copied to the planner, never changed. */
export default function SharedBuildView({ build }: { build: SharedBuild }) {
  const openBuild = useOpenBuild();
  const t = useT("build");
  const { details, missing } = build;
  const products = BuildProducts.filter((product) => details[product]);
  const parts = products.flatMap((product) => [details[product]].flat() as Part.Summary[]);
  const ids = parts.map(({ id }) => id);
  const offers = useOffers(ids);
  const price = usePriceColumn(offers);

  return (
    <div className="w-full space-y-6">
      <PageHeader
        title={<span className="wrap-anywhere">{build.name}</span>}
        description={t("sharedText")}
        actions={
          products.length > 0 && (
            <PrimaryButton onClick={() => openBuild(build, null)}>
              {t("openInPlanner")}
            </PrimaryButton>
          )
        }
      />
      {missing > 0 && (
        <Surface className="p-4 text-sm">{t("missingParts", { count: missing })}</Surface>
      )}
      <BuildTotal partIds={ids} />
      {products.map((product) => (
        <Surface key={product}>
          <ProductHeading product={product} />
          <SummaryTable
            part={product}
            data={[details[product]].flat() as Part.Summary[]}
            columns={[price]}
            compact
          />
        </Surface>
      ))}
    </div>
  );
}

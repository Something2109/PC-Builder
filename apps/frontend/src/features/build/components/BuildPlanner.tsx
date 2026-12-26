"use client";

import BuildProductList from "@/features/build/components/List";
import BuildValidateForm from "@/features/build/components/BuildValidateForm";
import MobileStatusBar from "@/features/build/components/MobileStatusBar";
import BuildResultList from "@/features/build/components/Result";
import SaveBuildPanel from "@/features/build/components/SaveBuildPanel";
import { BuildProducts, useBuildContext } from "@/features/build/hooks/BuildContext";
import BuildTotal from "@/features/retail/components/BuildTotal";
import { useT } from "@/i18n/client";
import { PageHeader } from "@/layout/Page";
import { RedirectButton } from "@/ui/Button";
import { Surface, Well } from "@/ui/Surface";
import { partIds } from "@pc-builder/shared/build/saved";
import Part, { Products } from "@pc-builder/shared/part";

/** @param available The products with parts to choose from. */
export default function BuildPlanner({ available }: { available: Products[] }) {
  const { details, list, clear } = useBuildContext();
  const t = useT("build");

  // Selected count
  const selectedCount = Object.keys(details).length;
  const products = BuildProducts.filter(
    (product) => available.includes(product) || details[product]
  );
  const totalCategories = products.length;

  // Calculate PSU requirements & CPU TDP
  let cpuTdp = 0;
  if (details[Products.CPU]) {
    const cpu = details[Products.CPU] as Part.Summary<Products.CPU>;
    if (cpu.tdp) cpuTdp = Number(cpu.tdp);
  }

  let maxMinPsu = 0;
  if (details[Products.GRAPHIC_CARD]) {
    const gpus = (
      Array.isArray(details[Products.GRAPHIC_CARD])
        ? details[Products.GRAPHIC_CARD]
        : [details[Products.GRAPHIC_CARD]]
    ) as Part.Summary<Products.GRAPHIC_CARD>[];
    gpus.forEach((gpu) => {
      if (gpu.minimum_psu) {
        maxMinPsu = Math.max(maxMinPsu, Number(gpu.minimum_psu));
      }
    });
  }

  let selectedPsuWattage = 0;
  if (details[Products.PSU]) {
    const psu = details[Products.PSU] as Part.Summary<Products.PSU>;
    if (psu.wattage) selectedPsuWattage = Number(psu.wattage);
  }

  const hasPsuWarning = selectedPsuWattage > 0 && maxMinPsu > 0 && selectedPsuWattage < maxMinPsu;
  const hasPsuSuccess = selectedPsuWattage > 0 && maxMinPsu > 0 && selectedPsuWattage >= maxMinPsu;

  return (
    <div className="w-full space-y-6 pb-16 lg:pb-0">
      <PageHeader
        title={t("planner")}
        description={t("plannerText")}
        actions={
          <>
            <RedirectButton href="/build/samples">{t("samples")}</RedirectButton>
            {/* Loaded ahead by a visitor, it would be the sign in page, and still be once signed in. */}
            <RedirectButton href="/build/saved" prefetch={false}>
              {t("myBuilds")}
            </RedirectButton>
          </>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Main Column */}
        <div className="lg:col-span-2 space-y-6">
          <BuildProductList products={products} />
        </div>

        {/* Sidebar Column */}
        <div className="lg:col-span-1 lg:sticky lg:top-24 space-y-6">
          {/* Build Overview Card */}
          <Surface>
            <h2 className="text-xl font-bold tracking-tight mb-4 text-text">{t("summary")}</h2>

            <div className="space-y-4">
              {/* Progress Bar */}
              <div>
                <div className="flex justify-between text-sm font-semibold text-text/75 mb-1.5">
                  <span>{t("selectedParts")}</span>
                  <span>
                    {selectedCount} / {totalCategories}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-border overflow-hidden">
                  <div
                    className="h-full bg-accent transition-all duration-500 rounded-full"
                    style={{ width: `${(selectedCount / totalCategories) * 100}%` }}
                  />
                </div>
              </div>

              <BuildTotal partIds={partIds(list)} withBudget />

              {/* Stats Grid */}
              <div className="grid grid-cols-2 gap-3 text-sm">
                <Well>
                  <span className="text-sm text-text/65 block mb-0.5">{t("cpuTdp")}</span>
                  <span className="font-bold text-text">{cpuTdp > 0 ? `${cpuTdp} W` : "—"}</span>
                </Well>
                <Well>
                  <span className="text-sm text-text/65 block mb-0.5">{t("minimumPsu")}</span>
                  <span className="font-bold text-text">
                    {maxMinPsu > 0 ? `${maxMinPsu} W` : "—"}
                  </span>
                </Well>
              </div>

              {/* PSU Sufficiency Check */}
              {selectedPsuWattage > 0 && (
                <div className="well p-3.5 text-sm flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-text/65 block mb-0.5">{t("selectedPsu")}</span>
                    <span className="font-bold text-sm text-text">{selectedPsuWattage} W</span>
                  </div>
                  {hasPsuWarning && (
                    <span className="px-2.5 py-1 rounded-full bg-danger/10 border border-danger/20 text-danger font-bold">
                      {t("underpowered", { power: String(maxMinPsu) })}
                    </span>
                  )}
                  {hasPsuSuccess && (
                    <span className="px-2.5 py-1 rounded-full bg-success/10 border border-success/20 text-success font-bold">
                      {t("sufficient")}
                    </span>
                  )}
                  {!hasPsuWarning && !hasPsuSuccess && (
                    <span className="px-2.5 py-1 rounded-full bg-text/10 border border-text/20 text-text/70 font-semibold">
                      {t("selected")}
                    </span>
                  )}
                </div>
              )}

              {/* Actions */}
              {selectedCount > 0 && (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={clear}
                    className="w-full text-center py-2.5 px-3 border border-danger/20 hover:border-danger/40 text-danger/80 hover:text-danger bg-danger/5 hover:bg-danger/10 rounded-xl text-sm font-bold transition-all duration-200 cursor-pointer"
                  >
                    {t("reset")}
                  </button>
                </div>
              )}
            </div>
          </Surface>

          {selectedCount > 0 && <SaveBuildPanel />}

          {/* Validation Form and Results */}
          <Surface id="compatibility" className="scroll-mt-24 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold tracking-tight text-text">{t("compatibility")}</h2>
              <BuildValidateForm />
            </div>
            <BuildResultList />
          </Surface>
        </div>
      </div>

      <MobileStatusBar target="compatibility" />
    </div>
  );
}

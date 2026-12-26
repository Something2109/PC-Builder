"use client";

import useProductSummary from "@/features/build/hooks/ProductSummary";
import { useBuildContext } from "@/features/build/hooks/BuildContext";
import PricedTable from "@/features/retail/components/PricedTable";
import { SortSelect } from "@/features/part/components/filter/SortSelect";
import { FilterBar } from "@/features/part/components/filter/FilterBar";
import Part, { Product } from "@pc-builder/shared/part";
import { use, useCallback } from "react";
import { useRouter } from "next/navigation";
import { PageHeader, SidebarLayout } from "@/layout/Page";
import { PrimaryButton } from "@/ui/Button";
import { countPages, DEFAULT_PAGE_SIZE } from "@/utils/paging";
import LoadingPanel from "@/ui/Feedback/LoadingPanel";
import ErrorPanel from "@/ui/Feedback/ErrorPanel";
import { ColumnDef } from "@tanstack/react-table";
import { TablePagination } from "@/components/ui/Table";
import { useLabels, useLocale, useT } from "@/i18n/client";

export default function BuildProductSummary({
  params: productParams,
}: {
  params: Promise<{ product: Product.Name }>;
}) {
  const router = useRouter();
  const { product } = use(productParams);
  const { details, add: addDetails } = useBuildContext();
  const {
    loading,
    data,
    params,
    page,
    includeBuild,
    getHref,
    setParams,
    setIncludeBuild,
    refetch,
  } = useProductSummary(product);
  const t = useT("build");
  const label = useLabels();
  const locale = useLocale();
  const name = Product.Label[product];

  const clearFilters = () => setParams(new URLSearchParams());

  const add = useCallback(
    (defaultValue: Part.Summary) => {
      addDetails(defaultValue);
      router.push("/build");
    },
    [router, addDetails]
  );

  const addable = !details[product] || Array.isArray(details[product]);

  const selectColumn: (cols: ColumnDef<Part.Summary>[]) => ColumnDef<Part.Summary>[] = useCallback(
    (cols) => {
      return [
        {
          id: "select-action",
          header: () => "",
          cell: ({ row }) => {
            const defaultValue = row.original;
            if (!defaultValue || !addable) return null;
            return <PrimaryButton onClick={() => add(defaultValue)}>{t("select")}</PrimaryButton>;
          },
          meta: {
            className: "col-span-2 lg:w-px lg:whitespace-nowrap",
          },
        },
        ...cols,
      ];
    },
    [add, addable, t]
  );

  if (loading)
    return (
      <LoadingPanel
        className="h-[70vh]"
        text={t("loadingProducts", { products: label.plural(name) })}
      />
    );

  if (!data)
    return (
      <ErrorPanel
        className="h-[70vh]"
        text={t("noProduct", { product: label.inline(name) })}
        reset={refetch}
      />
    );

  return (
    <div className="w-full space-y-6">
      <PageHeader
        back={{ href: "/build", label: t("backToPlanner") }}
        title={t("selectTitle", { product: label.inline(name) })}
        description={t(includeBuild ? "showingCompatible" : "showing", { total: data.total })}
      />

      <SidebarLayout
        title={t("filters")}
        sidebar={
          <FilterBar
            key={params.toString()}
            onClear={clearFilters}
            action={(formData: FormData) => setParams(formData)}
            className="w-full"
            part={product}
            context={params}
          />
        }
      >
        {/* Control Bar (Toggle switch only) */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            {/* Custom Switch Toggle */}
            <label className="flex items-center gap-3 cursor-pointer group select-none">
              <div className="relative">
                <input
                  type="checkbox"
                  onChange={() => setIncludeBuild(!includeBuild)}
                  checked={includeBuild}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-border peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:border-border after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-accent" />
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-bold text-text group-hover:text-accent-link transition-colors">
                  {t("compatibleOnly")}
                </span>
                <span className="text-sm text-text/70">{t("compatibleOnlyText")}</span>
              </div>
            </label>
          </div>
          <SortSelect part={product} params={params} onChange={setParams} />
        </div>

        {/* Product Table */}
        <PricedTable part={product} data={data.list} columns={selectColumn} />

        {/* Pagination */}
        <TablePagination
          total={data.total}
          page={page}
          totalPages={countPages(data.total, DEFAULT_PAGE_SIZE)}
          getHref={getHref}
          entryLabel={locale === "en" ? `${name.toLowerCase()}s` : label.inline(name)}
        />
      </SidebarLayout>
    </div>
  );
}

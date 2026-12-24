"use client";

import useProductSummary from "@/features/build/hooks/ProductSummary";
import { useBuildContext } from "@/features/build/hooks/BuildContext";
import SummaryTable from "@/features/part/components/summary/SummaryTable";
import { SortSelect } from "@/features/part/components/filter/SortSelect";
import { FilterBar } from "@/features/part/components/filter/FilterBar";
import Part, { Product } from "@pc-builder/shared/part";
import { use, useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { PageHeader, SidebarLayout } from "@/layout/Page";
import { PrimaryButton } from "@/ui/Button";
import LoadingPanel from "@/ui/Feedback/LoadingPanel";
import ErrorPanel from "@/ui/Feedback/ErrorPanel";
import { ColumnDef } from "@tanstack/react-table";
import { TablePagination } from "@/components/ui/Table";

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
    setParams,
    setPage,
    setIncludeBuild,
    refetch,
  } = useProductSummary(product);

  // The filter fields keep their own state: a new key empties them on reset.
  const [filterKey, setFilterKey] = useState(0);
  const clearFilters = () => {
    setParams(new FormData());
    setFilterKey((key) => key + 1);
  };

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
            return <PrimaryButton onClick={() => add(defaultValue)}>Select</PrimaryButton>;
          },
          meta: {
            className: "col-span-2 lg:w-px lg:whitespace-nowrap",
          },
        },
        ...cols,
      ];
    },
    [add, addable]
  );

  if (loading)
    return <LoadingPanel className="h-[70vh]" text={`Loading ${Product.Label[product]}s`} />;

  if (!data)
    return (
      <ErrorPanel
        className="h-[70vh]"
        text={`Cannot find any ${Product.Label[product]} right now...`}
        reset={refetch}
      />
    );

  return (
    <div className="w-full space-y-6">
      <PageHeader
        back={{ href: "/build", label: "Back to Build Planner" }}
        title={`Select ${Product.Label[product]}`}
        description={`Showing ${data.total} ${includeBuild ? "compatible " : ""}components based on your search and filters.`}
      />

      <SidebarLayout
        title="Filters"
        sidebar={
          <FilterBar
            key={filterKey}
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
                  Compatible Parts Only
                </span>
                <span className="text-sm text-text/70">
                  Hide components that violate compatibility rules
                </span>
              </div>
            </label>
          </div>
          <SortSelect part={product} params={params} onChange={setParams} />
        </div>

        {/* Product Table */}
        <SummaryTable part={product} data={data.list} columns={selectColumn} />

        {/* Pagination */}
        <TablePagination
          total={data.total}
          page={page}
          totalPages={Math.ceil(data.total / Number(process.env.PageSize))}
          onPageChange={setPage}
          entryLabel={`${Product.Label[product].toLowerCase()}s`}
        />
      </SidebarLayout>
    </div>
  );
}

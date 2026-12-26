"use client";

import { Surface } from "@/ui/Surface";
import Link from "next/link";
import { ProductHeading } from "@/features/build/components/ProductHeading";
import { useBuildContext } from "@/features/build/hooks/BuildContext";
import { splitIssues } from "@/features/build/utils/status";
import { partIds } from "@pc-builder/shared/build/saved";
import { IssueSeverity, filterIssues } from "@pc-builder/shared/build/issue";
import { useIssueText } from "@/features/build/hooks/useIssueText";
import { useValidation } from "@/features/build/hooks/Validation";
import { PRICE_COLUMN_CLASS, PartPrice } from "@/features/retail/components/priceColumn";
import { useOffers } from "@/features/retail/hooks/useOffers";
import SummaryTable from "@/features/part/components/summary/SummaryTable";
import { useLabels, useT } from "@/i18n/client";
import Part, { Product, Products } from "@pc-builder/shared/part";
import { ColumnDef } from "@tanstack/react-table";

export default function BuildProductList({ products }: { products: Products[] }) {
  return (
    <div className="space-y-4">
      {products.map((product) => (
        <ProductTypeComponent key={product} product={product} />
      ))}
    </div>
  );
}

function ProductTypeComponent({ product }: { product: Products }) {
  const { details: context, list, remove: removeProduct } = useBuildContext();
  // The prices of the whole build: one request for every table and the total.
  const offers = useOffers(partIds(list));
  const { issueText } = useIssueText();
  const label = useLabels();
  const t = useT("build");
  const tRetail = useT("retail");
  const {
    result: { issues },
  } = useValidation();

  let details = context[product];
  if (!Array.isArray(details) && details) details = [details];

  const addable = !context[product] || Array.isArray(context[product]);
  // Every conflict about this product. The parts still to choose are listed with the result.
  const errorMessages = [
    ...new Set(
      filterIssues(splitIssues(issues).others, { product, severity: IssueSeverity.ERROR }).map(
        issueText
      )
    ),
  ];

  const hasError = errorMessages.length > 0;

  const errorClass = hasError ? "ring-2 ring-danger/50" : "";

  // One column for both: the widest tables have no room for two.
  const actionColumn: ColumnDef<Part.Summary> = {
    id: "price-and-remove",
    header: () => tRetail("price"),
    cell: ({ row }) => {
      const defaultValue = row.original;
      if (!defaultValue) return null;
      return (
        <div className="flex flex-wrap items-center justify-between gap-2 lg:flex-col lg:items-end">
          <PartPrice partId={defaultValue.id} state={offers} />
          <button
            type="button"
            onClick={() => removeProduct(defaultValue)}
            className="px-3 py-1.5 rounded-lg text-sm font-semibold bg-danger/10 text-danger hover:bg-danger-solid hover:text-on-accent transition-all duration-200 cursor-pointer"
          >
            {t("remove")}
          </button>
        </div>
      );
    },
    meta: {
      className: PRICE_COLUMN_CLASS,
    },
  };

  return (
    <Surface className={errorClass}>
      {/* Category Header */}
      <ProductHeading product={product} />

      {/* Component Selection / Table */}
      <div className="w-full">
        {!details || details.length === 0 ? (
          <Link
            href={`/build/${product}`}
            className="well flex items-center justify-center gap-2 w-full py-6 text-text/70 hover:text-accent-link transition-colors font-bold group"
          >
            <span className="text-base group-hover:scale-120 transition-transform duration-250">
              +
            </span>{" "}
            {t("choose", { product: label.inline(Product.Label[product]) })}
          </Link>
        ) : (
          <SummaryTable
            part={product}
            data={details}
            columns={[actionColumn]}
            className=""
            compact
          />
        )}

        {/* Error Messages */}
        {errorMessages.map((message) => (
          <div
            key={message}
            className="mt-3 px-3 py-2.5 rounded-xl bg-danger/10 border border-danger/20 text-sm text-danger font-semibold flex items-center gap-2"
          >
            <span className="size-1.5 rounded-full bg-danger-solid animate-pulse" />
            <span>{message}</span>
          </div>
        ))}

        {/* Add Another (for multiple items support) */}
        {addable && details && details.length > 0 && (
          <div className="mt-3">
            <Link
              href={`/build/${product}`}
              className="button inline-flex! items-center gap-1.5 text-sm"
            >
              {t("addAnother", { product: label.inline(Product.Label[product]) })}
            </Link>
          </div>
        )}
      </div>
    </Surface>
  );
}

"use client";

import { Surface } from "@/ui/Surface";
import Image from "next/image";
import Link from "next/link";
import { useBuildContext } from "@/features/build/hooks/BuildContext";
import { splitIssues } from "@/features/build/utils/status";
import { IssueSeverity, filterIssues, formatIssue } from "@pc-builder/shared/build/issue";
import { useValidation } from "@/features/build/hooks/Validation";
import SummaryTable from "@/features/part/components/summary/SummaryTable";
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
  const { details: context, remove: removeProduct } = useBuildContext();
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
        (issue) => formatIssue(issue.code, issue.params as never)
      )
    ),
  ];

  const hasError = errorMessages.length > 0;

  const errorClass = hasError ? "ring-2 ring-danger/50" : "";

  const removeColumn: ColumnDef<Part.Summary> = {
    id: "remove-action",
    header: () => "",
    cell: ({ row }) => {
      const defaultValue = row.original;
      if (!defaultValue) return null;
      return (
        <button
          type="button"
          onClick={() => removeProduct(defaultValue)}
          className="px-3 py-1.5 rounded-lg text-sm font-semibold bg-danger/10 text-danger hover:bg-danger-solid hover:text-on-accent transition-all duration-200 cursor-pointer"
        >
          Remove
        </button>
      );
    },
    meta: {
      className: "text-right p-3",
    },
  };

  return (
    <Surface className={errorClass}>
      {/* Category Header */}
      <div className="flex items-center gap-3 mb-4">
        <div className="size-9 rounded-xl bg-accent/10 flex items-center justify-center">
          <Image
            src={`/images/icons/${product}.png`}
            alt=""
            width={20}
            height={20}
            className="dark:invert"
          />
        </div>
        <h3 className="text-lg font-bold tracking-tight text-text">{Product.Label[product]}</h3>
      </div>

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
            Choose {Product.Label[product]}
          </Link>
        ) : (
          <SummaryTable
            part={product}
            data={details}
            columns={[removeColumn]}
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
              + Add another {Product.Label[product]}
            </Link>
          </div>
        )}
      </div>
    </Surface>
  );
}

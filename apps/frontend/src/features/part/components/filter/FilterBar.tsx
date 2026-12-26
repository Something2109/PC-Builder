"use client";

import { Products } from "@pc-builder/shared/part";
import { useRouter } from "next/navigation";
import { lazy, FormHTMLAttributes, LazyExoticComponent, FunctionComponent, Suspense } from "react";

import { useT } from "@/i18n/client";
import { Button } from "@/ui/Button";
import { LoadingSpinner } from "@/ui/Feedback/LoadingSpinner";
import { Input } from "@/ui/Input";

import PartFilter from "./Part";

const FilterComponents: {
  [key in Products]: LazyExoticComponent<
    FunctionComponent<{ product: Products; context: URLSearchParams }>
  >;
} = {
  [Products.CPU]: lazy(() => import("@/features/part/components/filter/CPU")),
  [Products.GPU]: lazy(() => import("@/features/part/components/filter/GPU")),
  [Products.GRAPHIC_CARD]: lazy(() => import("@/features/part/components/filter/GraphicCard")),
  [Products.MAIN]: lazy(() => import("@/features/part/components/filter/Mainboard")),
  [Products.RAM]: lazy(() => import("@/features/part/components/filter/RAM")),
  [Products.HDD]: lazy(() => import("@/features/part/components/filter/HDD")),
  [Products.PSU]: lazy(() => import("@/features/part/components/filter/PSU")),
  [Products.CASE]: lazy(() => import("@/features/part/components/filter/Case")),
  [Products.COOLER]: lazy(() => import("@/features/part/components/filter/Cooler")),
  [Products.AIO]: lazy(() => import("@/features/part/components/filter/AIO")),
  [Products.FAN]: lazy(() => import("@/features/part/components/filter/Fan")),
  [Products.SSD]: lazy(() => import("@/features/part/components/filter/SSD")),
  [Products.CPU_BLOCK]: lazy(() => import("@/features/part/components/filter/CPUBlock")),
  [Products.PUMP]: lazy(() => import("@/features/part/components/filter/Pump")),
  [Products.RADIATOR]: lazy(() => import("@/features/part/components/filter/Radiator")),
  [Products.ACCESSORY]: lazy(() => import("@/features/part/components/filter/Accessory")),
};

export function FilterBar({
  part,
  context,
  className,
  onClear,
  ...rest
}: {
  part: Products;
  context: URLSearchParams;
  /** Called by the Reset button instead of opening the unfiltered part list. */
  onClear?: () => void;
} & FormHTMLAttributes<HTMLFormElement>) {
  const t = useT("part");
  const router = useRouter();

  if (!FilterComponents[part]) return;

  const Component = FilterComponents[part];
  const options = new URLSearchParams(context);

  const defaultAction = (formData: FormData) => {
    const searchParams = new URLSearchParams();

    formData.forEach((value, key) => {
      if (typeof value === "string" && value.trim() !== "") {
        searchParams.append(key, value);
      }
    });

    router.push(`/part/${part}?${searchParams.toString()}`);
  };

  const actionHandler = rest.action ?? (rest.onSubmit ? undefined : defaultAction);

  return (
    <form className={`flex flex-col gap-5 ${className}`} action={actionHandler} {...rest}>
      {/* Filtering keeps the chosen order */}
      {["sort_key", "sort_order"].map((name) => {
        const value = options.get(name);
        return value && <input key={name} type="hidden" name={name} value={value} />;
      })}

      <div className="flex flex-col gap-4">
        {/* Search input field */}
        <div className="well w-full flex items-center gap-2 px-3 py-2 focus-within:border-accent focus-within:ring-1 focus-within:ring-accent">
          <svg
            className="w-4 h-4 text-text/65 shrink-0"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2.5"
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
          <Input
            className="focus:outline-none bg-transparent text-sm w-full"
            name="q"
            defaultValue={options.get("q") || ""}
            placeholder={t("searchParts")}
          />
        </div>

        <fieldset>
          <legend className="text-sm font-semibold text-text/75 mb-1.5">{t("priceInStock")}</legend>
          <div className="flex items-center gap-2">
            {(["min", "max"] as const).map((limit) => (
              <Input
                key={limit}
                className="well focus:outline-none focus:border-accent text-sm w-full min-w-0 px-3 py-2"
                type="number"
                min={0}
                step="any"
                name={`price_${limit}`}
                aria-label={limit === "min" ? t("lowestPrice") : t("highestPrice")}
                defaultValue={options.get(`price_${limit}`) ?? ""}
                placeholder={limit === "min" ? t("priceFrom") : t("priceTo")}
              />
            ))}
          </div>
        </fieldset>

        {/* Filters wrapping and stacking container */}
        <div className="flex flex-wrap gap-2.5">
          <PartFilter product={part} context={options} />
          <Suspense fallback={<LoadingSpinner text={t("loadingFilters")} />}>
            <Component product={part} context={options} />
          </Suspense>
        </div>
      </div>

      {/* Buttons */}
      <div className="flex gap-3">
        <Button
          type="reset"
          onClick={() => (onClear ? onClear() : router.push(`/part/${part}`))}
          className="flex-1 py-2 text-sm"
        >
          {t("reset")}
        </Button>
        <Button type="submit" className="btn-primary flex-1">
          {t("filter")}
        </Button>
      </div>
    </form>
  );
}

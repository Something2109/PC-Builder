"use client";

import { UnitInterface } from "@pc-builder/shared/Units";
import { useState } from "react";

import { useT } from "@/i18n/client";

import { OptionSelect } from "./Input";
import { RowWrapper } from "./Layout/FlexWrapper";

export function SuffixDisplay({
  suffix,
  children,
}: {
  suffix: string;
  children?: string | number | null;
}) {
  return children && `${children}\u00a0${suffix}`;
}

export function UnitDisplay<T extends string>({
  defaultValue,
  Unit,
  defaultUnit,
  displayUnit,
}: Readonly<{
  defaultValue?: number | null;
  Unit: UnitInterface<T>;
  defaultUnit: NoInfer<T>;
  displayUnit?: NoInfer<T>[];
}>) {
  const t = useT("ui");
  const [unitName, setUnit] = useState<T>(defaultUnit);

  if (!defaultValue) return undefined;

  displayUnit ??= Unit.list();
  const value = Unit.exchange(defaultValue, defaultUnit, unitName);

  return (
    <RowWrapper className="items-baseline">
      <p>{value}</p>
      <OptionSelect
        className="disabled:text-muted"
        title={t("unitChange")}
        aria-label={t("unitChange")}
        onChange={(e) => setUnit(e.currentTarget.value as T)}
        value={unitName}
        options={displayUnit}
        disabled={displayUnit.length === 1}
        required
      />
    </RowWrapper>
  );
}

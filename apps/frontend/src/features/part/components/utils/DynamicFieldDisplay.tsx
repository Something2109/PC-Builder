"use client";

import React from "react";
import { z } from "zod";

import { useT } from "@/i18n/client";
import { SuffixDisplay, UnitDisplay } from "@/ui/Display";

import { inspectFieldSchema } from "./schemaInspector";

interface DynamicFieldDisplayProps {
  schema: z.ZodTypeAny;
  value: unknown;
}

export function DynamicFieldDisplay({ schema, value }: DynamicFieldDisplayProps) {
  const t = useT("part");

  if (value === undefined || value === null) {
    return <span className="text-text/65">-</span>;
  }

  const fieldConfig = inspectFieldSchema(schema);

  switch (fieldConfig.type) {
    case "number":
      if (fieldConfig.unitConfig) {
        return (
          <UnitDisplay
            Unit={fieldConfig.unitConfig.unit}
            defaultUnit={fieldConfig.unitConfig.target}
            defaultValue={value as number}
          />
        );
      }

      if (fieldConfig.suffixConfig) {
        return (
          <SuffixDisplay suffix={fieldConfig.suffixConfig.suffix}>{value as number}</SuffixDisplay>
        );
      }

      return <span>{value as number}</span>;

    case "boolean":
      return (
        <span
          className={`inline-flex px-2 py-0.5 text-sm font-bold rounded-md ${
            value ? "bg-success/10 text-success" : "bg-danger/10 text-danger"
          }`}
        >
          {value ? t("yes") : t("no")}
        </span>
      );

    case "enum":
    case "string":
    default:
      return <span>{String(value)}</span>;
  }
}

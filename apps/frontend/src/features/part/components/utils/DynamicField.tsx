import { DeepKeys } from "@tanstack/react-form";
import React from "react";
import { z } from "zod";

import { FieldApi } from "@/type/form";
import { ChoiceInput, Input, NumberInput, OptionSelect, SuffixInput, UnitInput } from "@/ui/Input";

import { inspectFieldSchema } from "./schemaInspector";
import { mapChange } from "./TanstackForm";

interface DynamicFieldProps<TParentData extends object, TName extends DeepKeys<TParentData>> {
  field: FieldApi<TParentData, TName>;
  schema: z.ZodTypeAny;
  label: string;
}

export function DynamicField<TParentData extends object, TName extends DeepKeys<TParentData>>({
  field,
  schema,
  label,
}: DynamicFieldProps<TParentData, TName>) {
  const fieldConfig = inspectFieldSchema(schema);
  const changeNumber = (value: number | null) =>
    field.handleChange(value as Parameters<typeof field.handleChange>[0]);

  switch (fieldConfig.type) {
    case "number":
      if (fieldConfig.unitConfig) {
        return (
          <UnitInput
            Unit={fieldConfig.unitConfig.unit}
            defaultUnit={fieldConfig.unitConfig.target}
            placeholder={label}
            value={field.state.value as number | null}
            name={field.name as string}
            onChange={changeNumber}
          />
        );
      }

      if (fieldConfig.suffixConfig) {
        return (
          <SuffixInput
            suffix={fieldConfig.suffixConfig.suffix}
            placeholder={label}
            value={field.state.value as number | null}
            name={field.name as string}
            onChange={changeNumber}
          />
        );
      }

      return (
        <NumberInput
          placeholder={label}
          name={field.name as string}
          value={field.state.value as number | null}
          onChange={changeNumber}
        />
      );

    case "enum":
      return (
        <OptionSelect
          aria-label={label}
          options={fieldConfig.options || []}
          required={fieldConfig.isRequired}
          name={field.name as string}
          {...mapChange(field)}
        />
      );

    case "boolean":
      return (
        <ChoiceInput
          type="checkbox"
          name={field.name as string}
          checked={!!field.state.value}
          onChange={(e) =>
            field.handleChange(e.target.checked as Parameters<typeof field.handleChange>[0])
          }
        />
      );

    case "string":
    default:
      return (
        <Input type="text" placeholder={label} name={field.name as string} {...mapChange(field)} />
      );
  }
}

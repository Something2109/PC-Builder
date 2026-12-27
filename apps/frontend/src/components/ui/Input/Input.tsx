"use client";

import { UnitInterface } from "@pc-builder/shared/Units";
import { DetailedHTMLProps, InputHTMLAttributes, useState } from "react";

import { RowWrapper } from "../Layout/FlexWrapper";
import { mergeClass } from "../mergeClass";
import { defaultStyle } from "./base";

export type InputProps = DetailedHTMLProps<InputHTMLAttributes<HTMLInputElement>, HTMLInputElement>;

export function Input({ className, ...rest }: InputProps) {
  return <input className={mergeClass(defaultStyle, className)} {...rest} />;
}

export type NumberInputProps = Omit<
  InputProps,
  "type" | "value" | "defaultValue" | "onChange" | "onBlur"
> & {
  value: number | null | undefined;
  /** Null when the input is empty. */
  onChange: (value: number | null) => void;
};

/**
 * The text of an input which holds a number. What is being written ("3.", "3500 MHz") stays as
 * it is until the input is left, or the value is changed elsewhere.
 *
 * @param parse Reads the number of a text: null when it has none, undefined when it is not one.
 */
function useNumberText(
  { value = null, onChange }: Pick<NumberInputProps, "value" | "onChange">,
  parse: (text: string) => number | null | undefined,
  format: (value: number) => string
) {
  const [draft, setDraft] = useState<{ text: string; value: number | null } | null>(null);
  const formatted = value === null ? "" : format(value);

  return {
    value: draft && draft.value === value ? draft.text : formatted,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      const text = e.target.value;
      const next = parse(text);
      setDraft({ text, value: next === undefined ? value : next });
      if (next !== undefined) onChange(next);
    },
    onBlur: () => setDraft(null),
  };
}

const parseNumber = (text: string) => {
  if (!text.trim()) return null;
  const number = Number(text);
  return Number.isNaN(number) ? undefined : number;
};

export function NumberInput({ value, onChange, ...rest }: NumberInputProps) {
  const text = useNumberText({ value, onChange }, parseNumber, String);
  return <Input type="number" step="any" {...rest} {...text} />;
}

export function SuffixInput({ suffix, ...rest }: { suffix: string } & NumberInputProps) {
  return (
    <RowWrapper className="items-center gap-2 w-full">
      <NumberInput {...rest} />
      <span className="text-sm font-semibold text-text/65 whitespace-nowrap bg-border/40 px-3 py-1.5 rounded-xl border border-border/60">
        {suffix}
      </span>
    </RowWrapper>
  );
}

/** A number in the {@link defaultUnit}, which can be written in any of the units. */
export function UnitInput<T extends string>({
  Unit,
  defaultUnit,
  value,
  onChange,
  ...rest
}: {
  Unit: UnitInterface<T>;
  defaultUnit: NoInfer<T>;
} & NumberInputProps) {
  const parse = (text: string) => {
    const [number, unit] = Unit.parse(text) ?? [parseNumber(text), defaultUnit];
    return typeof number === "number" ? Unit.exchange(number, unit, defaultUnit) : number;
  };
  const text = useNumberText({ value, onChange }, parse, (number) => `${number} ${defaultUnit}`);

  return <Input {...rest} {...text} />;
}

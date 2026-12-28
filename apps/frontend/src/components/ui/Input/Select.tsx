"use client";

import { useId, useMemo, useRef, useState } from "react";

import { useT } from "@/i18n/client";

import { mergeClass } from "../mergeClass";
import DropdownWrapper from "./DropdownWrapper";
import { useActiveOption } from "./useActiveOption";

// ─── Types ────────────────────────────────────────────────────────────────────

type OptionType = string | number;
type OptionWithLabelType = {
  label: string;
  value: OptionType;
};
type OptionListType = (string | number | OptionWithLabelType)[];
type SelectOptionsType = OptionListType | Record<string, OptionListType>;

export interface SelectProps {
  name?: string;
  label?: string;
  labelHtmlFor?: string;
  defaultValue?: string | number | (string | number)[];
  value?: string | number | (string | number)[];
  onChange?: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  multiple?: boolean;
  className?: string;
  id?: string;
  title?: string;
  /** The name, where there is no visible label. */
  "aria-label"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
  // Pass-through to the native select
  [key: string]: unknown;
}

export interface OptionSelectProps extends SelectProps {
  options: SelectOptionsType;
  /** React 19 plain ref — still typed as HTMLSelectElement for backward compat */
  ref?: React.Ref<HTMLSelectElement>;
}

/** The letters typed with a longer pause, in milliseconds, start a new search. */
const TYPING_PAUSE = 500;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function flatOptions(options: OptionListType): Array<{ value: string; label: string }> {
  return options.map((o) => {
    if (o !== null && typeof o === "object" && "label" in o && "value" in o) {
      return { value: String(o.value), label: String(o.label) };
    }
    return { value: String(o), label: String(o) };
  });
}

// ─── OptionSelect ─────────────────────────────────────────────────────────────
// A custom-styled dropdown that wraps a hidden native <select> for full form
// compatibility: ref forwarding, required validation, name, and form submission.

export function OptionSelect({
  options,
  required,
  disabled,
  defaultValue = "",
  value: controlledValue,
  onChange,
  placeholder,
  label,
  labelHtmlFor,
  name,
  className,
  id,
  ref,
  multiple,
  title,
  "aria-label": ariaLabel,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
  ...rest
}: OptionSelectProps) {
  const t = useT("ui");
  const uid = useId();
  const isControlled = controlledValue !== undefined;

  const normalizedDefault = useMemo(() => {
    if (multiple) {
      if (Array.isArray(defaultValue)) {
        return defaultValue.map(String);
      }
      return defaultValue ? [String(defaultValue)] : [];
    }
    return String(defaultValue ?? "");
  }, [defaultValue, multiple]);

  const [prevDefault, setPrevDefault] = useState(normalizedDefault);
  const [internalValue, setInternalValue] = useState(normalizedDefault);

  const isSame = multiple
    ? Array.isArray(normalizedDefault) &&
      Array.isArray(prevDefault) &&
      normalizedDefault.length === prevDefault.length &&
      normalizedDefault.every((v, i) => v === prevDefault[i])
    : normalizedDefault === prevDefault;

  if (!isSame) {
    setPrevDefault(normalizedDefault);
    setInternalValue(normalizedDefault);
  }

  const rawValue = isControlled ? controlledValue : internalValue;
  const value = useMemo(() => {
    if (multiple) {
      if (Array.isArray(rawValue)) {
        return rawValue.map(String);
      }
      return rawValue ? [String(rawValue)] : [];
    }
    return String(rawValue ?? "");
  }, [rawValue, multiple]);

  const [isOpen, setIsOpen] = useState(false);

  // The option which chooses nothing is before the others
  const first = required ? 0 : 1;
  const { flat, groups } = useMemo(() => {
    if (Array.isArray(options)) return { flat: flatOptions(options), groups: null };

    let start = first;
    const groups = Object.entries(options).map(([group, values]) => {
      const list = flatOptions(values);
      start += list.length;
      return { group, list, start: start - list.length };
    });
    return { flat: groups.flatMap(({ list }) => list), groups };
  }, [options, first]);
  const items = required
    ? flat
    : [{ value: "", label: multiple ? t("clearAll") : t("none") }, ...flat];

  const listId = `${uid}-list`;
  const boxRef = useRef<HTMLButtonElement>(null);
  const { active, activeId, optionId, setActive, target } = useActiveOption(listId, items.length);

  const displayLabel = useMemo(() => {
    if (Array.isArray(value)) {
      const selectedLabels = value
        .map((val) => flat.find((o) => o.value === val)?.label || val)
        .filter(Boolean);
      if (selectedLabels.length > 0) {
        return selectedLabels.join(", ");
      }
      return placeholder || (required ? t("select") : t("none"));
    } else {
      return (
        flat.find((o) => o.value === value)?.label ||
        value ||
        placeholder ||
        (required ? t("select") : t("none"))
      );
    }
  }, [flat, value, placeholder, required, t]);

  const inputId = id ?? labelHtmlFor ?? name ?? uid;

  const commit = (val: string) => {
    let newValue: string | string[];
    if (multiple) {
      if (val === "") {
        newValue = [];
      } else {
        const currentValues = Array.isArray(value) ? value : value ? [value] : [];
        if (currentValues.includes(val)) {
          newValue = currentValues.filter((v) => v !== val);
        } else {
          newValue = [...currentValues, val];
        }
      }
    } else {
      newValue = val;
      setIsOpen(false);
    }

    if (!isControlled) setInternalValue(newValue);

    // Fire a synthetic onChange event so existing handlers keep working unchanged
    if (onChange) {
      const nativeSelect = document.getElementById(`${inputId}-native`) as HTMLSelectElement | null;
      if (nativeSelect) {
        if (multiple) {
          const optionValues = Array.isArray(newValue) ? newValue : [newValue];
          Array.from(nativeSelect.options).forEach((opt) => {
            opt.selected = optionValues.includes(opt.value);
          });
        } else {
          nativeSelect.value = val;
        }
        nativeSelect.dispatchEvent(new Event("change", { bubbles: true }));
      }
    }
  };

  const isSelected = (val: string) => {
    if (Array.isArray(value)) {
      return value.includes(val);
    }
    return value === val;
  };

  const open = () => {
    setActive(
      Math.max(
        items.findIndex((o) => isSelected(o.value)),
        0
      )
    );
    setIsOpen(true);
  };

  const typed = useRef({ text: "", at: 0 });
  /** Go to the next option which starts with the letters typed in a row. */
  const find = (letter: string, now: number) => {
    const isNew = now - typed.current.at > TYPING_PAUSE;
    const text = (isNew ? "" : typed.current.text) + letter.toLowerCase();
    typed.current = { text, at: now };

    // A new search leaves the current option, more letters can keep it
    const from = Math.max(active, 0) + (isNew && isOpen ? 1 : 0);
    const order = items.map((_, i) => (from + i) % items.length);
    const found = order.find((i) => items[i].label.toLowerCase().startsWith(text));
    if (found !== undefined) setActive(found);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Tab") return setIsOpen(false);

    const next = target(e.key);
    const isLetter = e.key.length === 1 && e.key !== " ";
    if (e.key === "Escape") {
      if (!isOpen) return;
      // Only the list closes, not the window around it
      e.stopPropagation();
      setIsOpen(false);
    } else if (isLetter) {
      if (!isOpen) open();
      find(e.key, e.timeStamp);
    } else if (next === undefined && e.key !== "Enter" && e.key !== " ") {
      return;
    } else if (!isOpen) {
      open();
    } else if (next !== undefined) {
      setActive(next);
    } else if (active >= 0) {
      commit(items[active].value);
    }
    e.preventDefault();
  };

  const drawOption = (o: { value: string; label: string }, i: number) => {
    const isNone = o.value === "" && !required;
    const isChosen = isNone && Array.isArray(value) ? value.length === 0 : isSelected(o.value);
    return (
      <div
        key={o.value}
        id={optionId(i)}
        role="option"
        aria-selected={isChosen}
        onClick={() => {
          setActive(i);
          commit(o.value);
        }}
        className={mergeClass(
          "w-full px-3 py-2 rounded-lg text-left text-sm hover:bg-card/5 transition cursor-pointer",
          [
            isNone && !isChosen ? "text-muted" : "text-text",
            isChosen ? "bg-card/5" : "",
            isChosen && !isNone ? "font-medium" : "",
            i === active ? "ring-2 ring-inset ring-accent/60" : "",
          ].join(" ")
        )}
      >
        {o.label}
      </div>
    );
  };

  return (
    <DropdownWrapper
      label={label}
      labelHtmlFor={inputId}
      isOpen={isOpen}
      onClose={() => setIsOpen(false)}
      className={className}
      trigger={
        <>
          {/* Hidden native <select> — carries the real value for form submission,
              ref forwarding, and required validation */}
          <select
            ref={ref}
            id={`${inputId}-native`}
            name={name}
            required={required}
            disabled={disabled}
            multiple={multiple}
            value={value}
            aria-hidden="true"
            tabIndex={-1}
            onChange={(e) => {
              if (multiple) {
                const selectedOptions = Array.from(e.target.selectedOptions).map(
                  (opt) => opt.value
                );
                if (!isControlled) setInternalValue(selectedOptions);
                onChange?.(e);
              } else {
                if (!isControlled) setInternalValue(e.target.value);
                onChange?.(e);
              }
            }}
            className="sr-only"
            {...rest}
          >
            {!multiple && !required && <option value="">{t("none")}</option>}
            {flat.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>

          {/* The visible box. It keeps the focus while the list is open. */}
          <button
            id={inputId}
            ref={boxRef}
            type="button"
            role="combobox"
            aria-haspopup="listbox"
            aria-expanded={isOpen}
            aria-controls={isOpen ? listId : undefined}
            aria-activedescendant={isOpen ? activeId : undefined}
            aria-required={required}
            aria-label={ariaLabel}
            aria-describedby={ariaDescribedBy}
            aria-invalid={ariaInvalid}
            title={title}
            disabled={disabled}
            onClick={() => (isOpen ? setIsOpen(false) : open())}
            onKeyDown={onKeyDown}
            // Some browsers click a button when the space bar is released
            onKeyUp={(e) => e.key === " " && e.preventDefault()}
            className={mergeClass(
              "w-full text-left bg-background/40 border border-border/70 rounded-xl pl-4 pr-10 py-2.5 text-sm transition-all duration-200 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 disabled:opacity-50 disabled:cursor-not-allowed",
              (Array.isArray(value) ? value.length > 0 : value) ? "text-text" : "text-text/65"
            )}
          >
            {displayLabel}
          </button>

          {/* Chevron icon */}
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-text/65">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 20 20"
              fill="none"
              className={mergeClass(
                "w-4 h-4 transition-transform duration-200",
                isOpen ? "rotate-180" : ""
              )}
            >
              <path
                d="M7 9l3 3 3-3"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        </>
      }
    >
      <div
        id={listId}
        role="listbox"
        aria-label={ariaLabel ?? label ?? title}
        aria-multiselectable={multiple}
        // The focus stays on the box
        onMouseDown={(e) => e.preventDefault()}
        className="space-y-1"
      >
        {!required && drawOption(items[0], 0)}
        {groups
          ? groups.map(({ group, start, list }) => (
              <div key={group} role="group" aria-label={group}>
                <div aria-hidden className="px-3 pt-2 pb-1 text-sm font-bold text-text/65">
                  {group}
                </div>
                {list.map((o, i) => drawOption(o, start + i))}
              </div>
            ))
          : flat.map((o, i) => drawOption(o, first + i))}
      </div>
    </DropdownWrapper>
  );
}

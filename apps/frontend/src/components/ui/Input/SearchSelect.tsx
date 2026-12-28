"use client";

import { useId, useRef, useState } from "react";

import { useT } from "@/i18n/client";

import { mergeClass } from "../mergeClass";
import DropdownWrapper from "./DropdownWrapper";
import { useActiveOption } from "./useActiveOption";

// Accepts a plain string array or an array of value/label objects
export type SearchSelectOption = string | { value: string; label?: string };

function resolveOption(option: SearchSelectOption): { value: string; label: string } {
  if (typeof option === "string") return { value: option, label: option };
  return { value: option.value, label: option.label ?? option.value };
}

export interface SearchSelectProps {
  options: SearchSelectOption[];
  name?: string;
  label?: string;
  labelHtmlFor?: string;
  defaultValue?: string;
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  allowCustom?: boolean;
  clearable?: boolean;
  className?: string;
  inputClassName?: string;
  /** Override the rendered option row. Receives resolved value + label. */
  renderOption?: (resolved: { value: string; label: string }) => React.ReactNode;
  /** Shown inside the panel when there is no option to choose */
  emptyMessage?: string;
}

export default function SearchSelect({
  options,
  name,
  label,
  labelHtmlFor,
  defaultValue = "",
  value: controlledValue,
  onChange,
  placeholder,
  allowCustom = false,
  clearable = true,
  className,
  inputClassName,
  renderOption,
  emptyMessage,
}: Readonly<SearchSelectProps>) {
  const t = useT("ui");
  const isControlled = controlledValue !== undefined;

  const normalizedDefault = defaultValue ?? "";
  const [prevDefault, setPrevDefault] = useState(normalizedDefault);
  const [internalValue, setInternalValue] = useState(normalizedDefault);

  if (normalizedDefault !== prevDefault) {
    setPrevDefault(normalizedDefault);
    setInternalValue(normalizedDefault);
  }

  const value = isControlled ? controlledValue : internalValue;
  const [isOpen, setIsOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Until something is typed, the list has every option and not only the chosen one
  const [isTyped, setIsTyped] = useState(false);
  const text = value.trim().toLowerCase();
  const resolved = options.map(resolveOption);
  const filtered = isTyped
    ? resolved.filter((o) => o.label.toLowerCase().includes(text))
    : resolved;

  const exactMatch = resolved.some((o) => o.label.toLowerCase() === text);
  const showCustom = allowCustom && isTyped && text !== "" && !exactMatch;
  const items = showCustom ? [...filtered, { value, label: value }] : filtered;

  const listId = useId();
  const { active, activeId, optionId, setActive, target } = useActiveOption(listId, items.length);

  const open = () => {
    if (isOpen) return;
    setIsTyped(false);
    setActive(-1);
    setIsOpen(true);
  };

  const commit = (val: string) => {
    if (!isControlled) setInternalValue(val);
    setIsOpen(false);
    onChange?.(val);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Tab") return setIsOpen(false);

    if (e.key === "Escape") {
      if (!isOpen) return;
      // Only the list closes, not the window around it
      e.stopPropagation();
      setIsOpen(false);
    } else if (e.key === "Enter") {
      // Without an option, the key sends the form as in any other input
      if (!isOpen || active < 0) return;
      commit(items[active].value);
    } else {
      // In a text, these two keys move the cursor
      const isInText = value !== "" && (e.key === "Home" || e.key === "End");
      const next = isInText ? undefined : target(e.key);
      if (next === undefined) return;

      const chosen = isOpen && isTyped ? -1 : resolved.findIndex((o) => o.value === value);
      open();
      setActive(isOpen && active >= 0 ? next : Math.max(chosen, 0));
    }
    e.preventDefault();
  };

  const handleClear = () => {
    commit("");
    inputRef.current?.focus();
  };

  const inputId = labelHtmlFor ?? name;

  return (
    <DropdownWrapper
      label={label}
      labelHtmlFor={inputId}
      isOpen={isOpen}
      onClose={() => setIsOpen(false)}
      className={className}
      trigger={
        <>
          {/* Hidden form input */}
          {name && <input type="hidden" name={name} value={value} />}

          {/* Visible text input */}
          <input
            ref={inputRef}
            id={inputId}
            type="text"
            role="combobox"
            aria-expanded={isOpen}
            aria-controls={isOpen ? listId : undefined}
            aria-autocomplete="list"
            aria-activedescendant={isOpen ? activeId : undefined}
            value={value}
            placeholder={placeholder ?? t("select")}
            autoComplete="off"
            onChange={(e) => {
              if (!isControlled) setInternalValue(e.target.value);
              onChange?.(e.target.value);
              setIsTyped(true);
              setActive(-1);
              setIsOpen(true);
            }}
            onFocus={open}
            onClick={open}
            onKeyDown={onKeyDown}
            // To another control. Dragging the scrollbar of the list goes to none.
            onBlur={(e) => e.relatedTarget && setIsOpen(false)}
            className={mergeClass(
              "w-full bg-background/40 border border-border/70 rounded-xl pl-4 pr-10 py-2.5 text-text focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 transition-all duration-200",
              inputClassName
            )}
          />

          {/* Clear button */}
          {clearable && value && (
            <button
              type="button"
              onClick={handleClear}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-text/65 hover:text-text/80 text-lg font-bold"
              aria-label={t("clearSelection")}
            >
              ×
            </button>
          )}
        </>
      }
    >
      <div
        id={listId}
        role="listbox"
        aria-label={label ?? placeholder}
        // The focus stays in the box
        onMouseDown={(e) => e.preventDefault()}
        className="space-y-1"
      >
        {items.map((o, i) => {
          const isCustom = i === filtered.length;
          return (
            <div
              key={isCustom ? "custom" : o.value}
              id={optionId(i)}
              role="option"
              aria-selected={!isCustom && o.value === value}
              onClick={() => commit(o.value)}
              className={mergeClass(
                "rounded-lg cursor-pointer",
                i === active ? "ring-2 ring-inset ring-accent/60" : ""
              )}
            >
              {!isCustom && renderOption ? (
                renderOption(o)
              ) : (
                <div
                  className={mergeClass(
                    "px-3 py-2 rounded-lg text-sm hover:bg-card/5 transition",
                    isCustom ? "text-accent-link font-semibold" : "text-text"
                  )}
                >
                  {isCustom ? t("addCustom", { value }) : o.label}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {items.length === 0 && (
        <div role="status" className="px-3 py-2 text-sm text-text/65 italic">
          {emptyMessage ?? t("noOptions")}
        </div>
      )}
    </DropdownWrapper>
  );
}

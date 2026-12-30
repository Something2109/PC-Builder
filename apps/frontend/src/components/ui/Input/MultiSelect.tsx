"use client";

import { useId, useRef, useState } from "react";

import { useT } from "@/i18n/client";

import { mergeClass } from "../mergeClass";
import DropdownWrapper from "./DropdownWrapper";
import { useActiveOption } from "./useActiveOption";

export type MultiSelectOption = {
  value: string;
  label: string;
  count?: number;
};

export interface MultiSelectProps {
  label: string;
  options: readonly MultiSelectOption[];
  value: string[];
  onChange: (value: string[]) => void;
  allowNew?: boolean;
  normalize?: (text: string) => string;
  max?: number;
  maxLength?: number;
  onOpen?: () => void;
  onSearch?: (text: string) => void;
  placeholder?: string;
  emptyMessage?: string;
  tooLongMessage?: string;
  maxReachedMessage?: string;
  removeLabel?: (label: string) => string;
  name?: string;
  id?: string;
  disabled?: boolean;
  className?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
}

type ListItem = MultiSelectOption & { isNew?: boolean };

const fold = (text: string) => text.normalize("NFC").trim().toLowerCase();

export function MultiSelect({
  label,
  options,
  value,
  onChange,
  allowNew = false,
  normalize,
  max,
  maxLength,
  onOpen,
  onSearch,
  placeholder,
  emptyMessage,
  tooLongMessage,
  maxReachedMessage,
  removeLabel,
  name,
  id,
  disabled = false,
  className,
  "aria-invalid": ariaInvalid,
  "aria-describedby": ariaDescribedBy,
}: Readonly<MultiSelectProps>) {
  const t = useT("ui");
  const uid = useId();
  const inputId = id ?? name ?? uid;
  const listId = `${uid}-list`;
  const inputRef = useRef<HTMLInputElement>(null);
  const openedRef = useRef(false);

  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");

  const labelByValue = new Map(options.map((option) => [option.value, option.label]));
  const needle = fold(query);
  const filtered = needle
    ? options.filter(
        (option) => fold(option.label).includes(needle) || fold(option.value).includes(needle)
      )
    : options;

  const candidate = allowNew ? (normalize ? normalize(query) : query.trim()) : "";
  const isTooLong = allowNew && maxLength !== undefined && candidate.length > maxLength;
  const isAtMax = max !== undefined && value.length >= max;
  const exists =
    candidate !== "" &&
    (options.some((option) => option.value === candidate) || value.includes(candidate));
  const showNew = allowNew && candidate !== "" && !isTooLong && !exists && !isAtMax;

  const items: ListItem[] = showNew
    ? [...filtered, { value: candidate, label: t("addCustom", { value: candidate }), isNew: true }]
    : [...filtered];

  const { active, activeId, optionId, setActive, target } = useActiveOption(listId, items.length);

  const open = () => {
    if (openedRef.current || disabled) return;
    openedRef.current = true;
    setActive(-1);
    setIsOpen(true);
    onOpen?.();
  };

  const close = () => {
    openedRef.current = false;
    setIsOpen(false);
  };

  const clearQuery = () => {
    if (query === "") return;
    setQuery("");
    onSearch?.("");
  };

  const toggle = (optionValue: string) => {
    if (value.includes(optionValue)) {
      onChange(value.filter((item) => item !== optionValue));
    } else if (!isAtMax) {
      onChange([...value, optionValue]);
    }
    clearQuery();
    setActive(-1);
  };

  const addCandidate = () => {
    if (!candidate || isTooLong) return;
    if (value.includes(candidate)) {
      clearQuery();
      setActive(-1);
      return;
    }
    if (isAtMax) return;
    onChange([...value, candidate]);
    clearQuery();
    setActive(-1);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (disabled) return;
    if (e.key === "Tab") {
      close();
      return;
    }

    if (e.key === "Escape") {
      if (!isOpen) return;
      e.stopPropagation();
      e.preventDefault();
      close();
      return;
    }

    if (e.key === "Enter") {
      e.preventDefault();
      if (isOpen && active >= 0 && items[active]) {
        const chosen = items[active];
        if (chosen.isNew) {
          addCandidate();
        } else {
          toggle(chosen.value);
        }
      } else if (allowNew) {
        addCandidate();
      } else if (!isOpen) {
        open();
      }
      return;
    }

    if (e.key === "Backspace" && query === "" && value.length > 0) {
      onChange(value.slice(0, -1));
      return;
    }

    const isInText = query !== "" && (e.key === "Home" || e.key === "End");
    const next = isInText ? undefined : target(e.key);
    if (next === undefined) return;

    e.preventDefault();
    if (!isOpen) {
      open();
      setActive(e.key === "ArrowUp" || e.key === "End" ? Math.max(items.length - 1, 0) : 0);
    } else {
      setActive(next);
    }
  };

  return (
    <DropdownWrapper
      label={label}
      labelHtmlFor={inputId}
      isOpen={isOpen}
      onClose={close}
      className={className}
      trigger={
        <div
          className={mergeClass(
            "flex flex-wrap items-center gap-1.5 w-full min-h-11 bg-background/40 border border-border/70 rounded-xl px-3 py-1.5 transition-all duration-200 focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20",
            disabled ? "opacity-50 cursor-not-allowed" : ""
          )}
        >
          {name && value.map((item) => <input key={item} type="hidden" name={name} value={item} />)}

          {value.map((item) => {
            const chipLabel = labelByValue.get(item) ?? item;
            return (
              <span
                key={item}
                className="inline-flex items-center gap-1 max-w-full rounded-lg bg-accent/10 text-accent-link border border-accent/20 pl-2.5 pr-1 py-0.5 text-sm font-semibold"
              >
                <span className="truncate">{chipLabel}</span>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onChange(value.filter((other) => other !== item))}
                  aria-label={removeLabel ? removeLabel(chipLabel) : `Remove ${chipLabel}`}
                  className="inline-flex items-center justify-center rounded-md w-6 h-6 pointer-coarse:min-w-11 pointer-coarse:min-h-11 text-accent-link/80 hover:text-text hover:bg-accent/15 transition-colors"
                >
                  ×
                </button>
              </span>
            );
          })}

          <input
            ref={inputRef}
            id={inputId}
            type="text"
            role="combobox"
            aria-expanded={isOpen}
            aria-controls={isOpen ? listId : undefined}
            aria-autocomplete="list"
            aria-activedescendant={isOpen ? activeId : undefined}
            aria-invalid={ariaInvalid}
            aria-describedby={ariaDescribedBy}
            value={query}
            disabled={disabled}
            placeholder={value.length === 0 ? (placeholder ?? t("select")) : undefined}
            autoComplete="off"
            onChange={(e) => {
              const nextQuery = e.target.value;
              setQuery(nextQuery);
              setActive(-1);
              open();
              onSearch?.(nextQuery);
            }}
            onFocus={open}
            onClick={open}
            onKeyDown={onKeyDown}
            onBlur={(e) => e.relatedTarget && close()}
            className="flex-1 min-w-24 bg-transparent py-1 text-sm text-text placeholder:text-text/65 focus:outline-none disabled:cursor-not-allowed"
          />
        </div>
      }
    >
      <div
        id={listId}
        role="listbox"
        aria-label={label}
        aria-multiselectable="true"
        onMouseDown={(e) => e.preventDefault()}
        className="space-y-1"
      >
        {items.map((option, index) => {
          const isSelected = !option.isNew && value.includes(option.value);
          const isBlocked = !option.isNew && isAtMax && !isSelected;
          return (
            <div
              key={option.isNew ? `new:${option.value}` : `opt:${option.value}`}
              id={optionId(index)}
              role="option"
              aria-selected={isSelected}
              aria-disabled={isBlocked || undefined}
              onClick={() => {
                if (option.isNew) {
                  addCandidate();
                } else {
                  toggle(option.value);
                }
              }}
              className={mergeClass(
                "flex items-center justify-between gap-2 px-3 py-2 pointer-coarse:min-h-11 rounded-lg text-sm transition",
                [
                  isBlocked ? "opacity-50 cursor-not-allowed" : "cursor-pointer hover:bg-card/5",
                  option.isNew ? "text-accent-link font-semibold" : "text-text",
                  isSelected ? "bg-accent/10 font-semibold text-accent-link" : "",
                  index === active ? "ring-2 ring-inset ring-accent/60" : "",
                ].join(" ")
              )}
            >
              <span className="truncate">{option.label}</span>
              {option.count !== undefined && (
                <span className="shrink-0 text-xs text-muted">{option.count}</span>
              )}
            </div>
          );
        })}
      </div>

      {isTooLong && tooLongMessage && (
        <div role="status" className="px-3 py-2 text-xs text-danger">
          {tooLongMessage}
        </div>
      )}

      {!isTooLong && isAtMax && maxReachedMessage && (
        <div role="status" className="px-3 py-2 text-xs text-muted">
          {maxReachedMessage}
        </div>
      )}

      {items.length === 0 && !isTooLong && !(isAtMax && maxReachedMessage) && (
        <div role="status" className="px-3 py-2 text-sm text-text/65 italic">
          {emptyMessage ?? t("noOptions")}
        </div>
      )}
    </DropdownWrapper>
  );
}

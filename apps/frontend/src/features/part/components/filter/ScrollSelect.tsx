"use client";

import type { ClientTexts } from "@/i18n/messages";

import { Products } from "@pc-builder/shared/part";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useEffect, useId, useRef, useState } from "react";

import { useDebounceValue } from "@/hooks/useDebounce";
import { useT } from "@/i18n/client";
import axiosInstance from "@/lib/axios";
import { DropdownWrapper, useActiveOption } from "@/ui/Input";
import { mergeClass } from "@/ui/mergeClass";

interface Option {
  id: number;
  name: string;
}

type SelectOption = Option | string;

/** The id and the name of an option. */
const readOption = (option: SelectOption): [id: string, name: string] =>
  typeof option === "object" && option !== null
    ? [String(option.id), String(option.name)]
    : [String(option), String(option)];

// Resolves names for initial selected IDs
function useResolvedNames(attribute: string, defaultValue: string[]) {
  const [selectedNames, setSelectedNames] = useState<Map<string, string>>(() => {
    const initialMap = new Map<string, string>();
    if (
      defaultValue &&
      defaultValue.length > 0 &&
      attribute !== "brand" &&
      attribute !== "series"
    ) {
      defaultValue.forEach((id) => initialMap.set(String(id), String(id)));
    }
    return initialMap;
  });

  useEffect(() => {
    if (attribute === "brand" || attribute === "series") {
      if (defaultValue && defaultValue.length > 0) {
        defaultValue.forEach(async (id) => {
          if (selectedNames.has(String(id))) return;
          try {
            const { data } = await axiosInstance.get(`/${attribute}/${id}`);
            setSelectedNames((prev) => {
              const next = new Map(prev);
              next.set(String(id), data.name);
              return next;
            });
          } catch (e) {
            console.error("Failed to fetch initial ID name:", id, e);
          }
        });
      }
    }
  }, [defaultValue, attribute, selectedNames]);

  return { selectedNames, setSelectedNames };
}

// Fetches options with TanStack Infinite Query & Debounces search input
function useInfiniteSelectQuery(
  product: Products,
  attribute: string,
  context: URLSearchParams,
  searchQuery: string
) {
  const debouncedSearchQuery = useDebounceValue(searchQuery, 300);

  const query = useInfiniteQuery({
    queryKey: ["partFilterInfinite", product, attribute, context.toString(), debouncedSearchQuery],
    queryFn: async ({ pageParam = 1 }) => {
      const params = new URLSearchParams(context);
      params.delete(attribute);
      params.set("page", String(pageParam));
      params.set("limit", "20");
      if (debouncedSearchQuery) {
        params.set("filter_q", debouncedSearchQuery);
      }

      const { data: resData } = await axiosInstance.get(`/part/filter/${product}/${attribute}`, {
        params,
      });
      return (resData[attribute] || []) as SelectOption[];
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) => {
      return lastPage.length >= 20 ? allPages.length + 1 : undefined;
    },
  });

  const options = query.data ? query.data.pages.flat() : [];

  return {
    options,
    fetchNextPage: query.fetchNextPage,
    hasNextPage: query.hasNextPage,
    isFetchingNextPage: query.isFetchingNextPage,
    isLoading: query.isLoading,
  };
}

interface ScrollSelectPanelProps {
  product: Products;
  attribute: string;
  context: URLSearchParams;
  selectedIds: string[];
  toggleOption: (id: string, optName: string) => void;
  /** The name of the list. */
  label: string;
  listId: string;
  /** Close the list, and give the focus back. */
  onClose: () => void;
}

// Dropdown Popover Sub-Component
function ScrollSelectPanel({
  product,
  attribute,
  context,
  selectedIds,
  toggleOption,
  label,
  listId,
  onClose,
}: Readonly<ScrollSelectPanelProps>) {
  const t = useT("part");
  const [searchQuery, setSearchQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Focus search input without scrolling the page to the bottom where dropdown-root resides
    searchInputRef.current?.focus({ preventScroll: true });
  }, []);

  const { options, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading } =
    useInfiniteSelectQuery(product, attribute, context, searchQuery);
  const { active, activeId, optionId, setActive, target } = useActiveOption(listId, options.length);

  const search = (text: string) => {
    setSearchQuery(text);
    setActive(-1);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    // The list is at the end of the page: the next control is the one after the button
    if (e.key === "Tab") return onClose();

    if (e.key === "Escape") {
      // Only the list closes, not the window around it
      e.stopPropagation();
      onClose();
    } else if (e.key === "Enter") {
      if (active >= 0) toggleOption(...readOption(options[active]));
    } else {
      // In a text, these two keys move the cursor
      const isInText = searchQuery !== "" && (e.key === "Home" || e.key === "End");
      const next = isInText ? undefined : target(e.key);
      if (next === undefined) return;
      setActive(next);
      if (next === options.length - 1 && hasNextPage && !isFetchingNextPage) fetchNextPage();
    }
    e.preventDefault();
  };

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    if (scrollHeight - scrollTop <= clientHeight + 30) {
      if (hasNextPage && !isFetchingNextPage) {
        fetchNextPage();
      }
    }
  };

  return (
    <>
      {/* Search bar */}
      <div className="p-3 border-b border-border flex items-center gap-2 bg-card/5">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={1.5}
          stroke="currentColor"
          className="w-4 h-4 text-text/65"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.604 10.604z"
          />
        </svg>
        <input
          ref={searchInputRef}
          type="text"
          role="combobox"
          aria-label={label}
          aria-expanded
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={activeId}
          autoComplete="off"
          onKeyDown={onKeyDown}
          placeholder={t("search")}
          value={searchQuery}
          onChange={(e) => search(e.target.value)}
          className="w-full bg-transparent border-none text-sm text-text placeholder-text/40 focus:outline-none focus:ring-0 p-0"
        />
        {searchQuery && (
          <button
            type="button"
            tabIndex={-1}
            onClick={() => {
              search("");
              searchInputRef.current?.focus({ preventScroll: true });
            }}
            className="text-text/65 hover:text-text/80 text-sm p-1"
          >
            {t("clear")}
          </button>
        )}
      </div>

      {/* Options List */}
      <div
        onScroll={handleScroll}
        className="max-h-60 overflow-y-auto p-2 space-y-1 custom-scrollbar"
      >
        {options.length === 0 && (
          <div role="status" className="py-8 text-center text-sm text-text/65">
            {isLoading ? t("loadingOptions") : t("noOptions")}
          </div>
        )}
        <div
          id={listId}
          role="listbox"
          aria-label={label}
          aria-multiselectable
          // The focus stays in the search
          onMouseDown={(e) => e.preventDefault()}
          className="space-y-1"
        >
          {options.map((option, i) => {
            const [id, name] = readOption(option);
            const isChecked = selectedIds.includes(id);
            return (
              <div
                key={id}
                id={optionId(i)}
                role="option"
                aria-selected={isChecked}
                onClick={() => {
                  setActive(i);
                  toggleOption(id, name);
                }}
                className={mergeClass(
                  "flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-card/5 cursor-pointer text-sm text-text transition",
                  i === active ? "ring-2 ring-inset ring-accent/60" : ""
                )}
              >
                <input
                  type="checkbox"
                  aria-hidden
                  tabIndex={-1}
                  readOnly
                  checked={isChecked}
                  className="pointer-events-none rounded border-border bg-transparent text-primary"
                />
                <span className="truncate">{name}</span>
              </div>
            );
          })}
        </div>

        {isFetchingNextPage && (
          <div className="py-2 text-center text-sm text-text/65 flex items-center justify-center gap-2">
            <div className="w-3.5 h-3.5 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
            {t("loadingMore")}
          </div>
        )}
      </div>
    </>
  );
}

interface ScrollSelectProps {
  name: string;
  product: Products;
  attribute: string;
  context: URLSearchParams;
  defaultValue?: string[];
  value?: string[];
  onChange?: (value: string[]) => void;
  /** One of the texts which start with "select". */
  placeholder: Extract<keyof ClientTexts["part"], `select${string}`>;
}

export default function ScrollSelect({
  name,
  product,
  attribute,
  context,
  defaultValue: _defaultValue = [],
  value,
  onChange,
  placeholder,
}: Readonly<ScrollSelectProps>) {
  const t = useT("part");
  const [isOpen, setIsOpen] = useState(false);
  const listId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Extract initial selected IDs directly from the query context (which is always correct)
  const initialSelectedIds = context.getAll(attribute);
  const [localSelectedIds, setLocalSelectedIds] = useState<string[]>(initialSelectedIds);

  // Keep track of the last URL query state we synced with
  const [lastUrlSelectedIds, setLastUrlSelectedIds] = useState<string[]>(initialSelectedIds);

  // Sync local selected IDs if URL context changes (e.g. from submission or reset)
  const urlIdsStr = initialSelectedIds.join(",");
  const lastUrlIdsStr = lastUrlSelectedIds.join(",");
  if (urlIdsStr !== lastUrlIdsStr) {
    setLastUrlSelectedIds(initialSelectedIds);
    setLocalSelectedIds(initialSelectedIds);
  }

  const selectedIds = value !== undefined ? value : localSelectedIds;
  const { selectedNames, setSelectedNames } = useResolvedNames(attribute, initialSelectedIds);

  const toggleOption = (id: string, optName: string) => {
    const nextSelected = selectedIds.includes(id)
      ? selectedIds.filter((item) => item !== id)
      : [...selectedIds, id];

    if (!selectedIds.includes(id)) {
      setSelectedNames((prev) => {
        const next = new Map(prev);
        next.set(id, optName);
        return next;
      });
    }

    if (onChange) {
      onChange(nextSelected);
    } else {
      setLocalSelectedIds(nextSelected);
    }
  };

  const getButtonText = () => {
    if (selectedIds.length === 0) {
      return t(placeholder);
    }
    const names = selectedIds.map((id) => selectedNames.get(id) || `ID: ${id}`);
    return names.join(", ");
  };

  return (
    <DropdownWrapper
      isOpen={isOpen}
      onClose={() => setIsOpen(false)}
      className="space-y-0!"
      panelClassName="overflow-hidden"
      trigger={
        <>
          {/* Hidden inputs to expose ID value for form submission (uncontrolled) */}
          {selectedIds.map((id) => (
            <input key={id} type="hidden" name={name} value={id} />
          ))}
          {/* Dropdown Toggle Button */}
          <button
            ref={buttonRef}
            type="button"
            aria-haspopup="listbox"
            aria-expanded={isOpen}
            aria-label={
              selectedIds.length > 0 ? `${t(placeholder)}: ${getButtonText()}` : undefined
            }
            onClick={() => setIsOpen(!isOpen)}
            className="w-full text-left bg-well px-4 py-2.5 rounded-xl text-text flex items-center justify-between text-sm"
          >
            <span className="truncate pr-4">{getButtonText()}</span>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              className={`w-4 h-4 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
            </svg>
          </button>
        </>
      }
    >
      <ScrollSelectPanel
        product={product}
        attribute={attribute}
        context={context}
        selectedIds={selectedIds}
        toggleOption={toggleOption}
        label={t(placeholder)}
        listId={listId}
        onClose={() => {
          setIsOpen(false);
          buttonRef.current?.focus({ preventScroll: true });
        }}
      />
    </DropdownWrapper>
  );
}

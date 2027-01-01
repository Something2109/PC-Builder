"use client";

import { MAX_TAG_LENGTH, MAX_TAGS, normalizeTag } from "@pc-builder/shared/article";
import { useState } from "react";

import { MultiSelect } from "@/ui/Input";

import { useArticleTags } from "../../hooks/useArticleTags";

export function TagInput({
  value,
  onChange,
  id,
  "aria-invalid": ariaInvalid,
  "aria-describedby": ariaDescribedBy,
}: Readonly<{
  value: string[];
  onChange: (tags: string[]) => void;
  id?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
}>) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const { data, isLoading, isError } = useArticleTags(search, isOpen);

  const options = (data ?? []).map(({ name, count }) => ({
    value: name,
    label: name,
    count,
  }));

  const emptyMessage = isError
    ? "Could not load tags"
    : isLoading
      ? "Loading tags..."
      : "Type to add a tag";

  return (
    <MultiSelect
      id={id}
      label="Tag"
      options={options}
      value={value}
      onChange={(next) => onChange(Array.from(new Set(next.map(normalizeTag).filter(Boolean))))}
      allowNew
      normalize={normalizeTag}
      max={MAX_TAGS}
      maxLength={MAX_TAG_LENGTH}
      onOpen={() => setIsOpen(true)}
      onSearch={setSearch}
      placeholder="Add tags..."
      emptyMessage={emptyMessage}
      tooLongMessage={`Tags must be at most ${MAX_TAG_LENGTH} characters`}
      maxReachedMessage={`At most ${MAX_TAGS} tags`}
      aria-invalid={ariaInvalid}
      aria-describedby={ariaDescribedBy}
    />
  );
}

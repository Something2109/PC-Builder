"use client";

import { MultiSelect } from "@/ui/Input";
import { Topics } from "@/utils/topics";

const OPTIONS = Topics.map((topic) => ({ value: topic, label: topic }));

/** Choose the topics whose page lists the article. Only those topics have a page. */
export function TopicInput({
  value,
  onChange,
  id,
  "aria-invalid": ariaInvalid,
  "aria-describedby": ariaDescribedBy,
}: Readonly<{
  value: string[];
  onChange: (topics: string[]) => void;
  id?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
}>) {
  return (
    <MultiSelect
      id={id}
      label="Topic"
      options={OPTIONS}
      value={value}
      onChange={onChange}
      placeholder="Select topics..."
      aria-invalid={ariaInvalid}
      aria-describedby={ariaDescribedBy}
    />
  );
}

"use client";

import { ContentName } from "@pc-builder/shared/article";

import { AutoGrowingTextArea } from "@/ui/Input";

import { BlockInputProps } from "./types";

export function ParagraphInput({ item, onChange }: BlockInputProps<ContentName.Paragraph>) {
  return (
    <div className="relative w-full flex items-start gap-2">
      <AutoGrowingTextArea
        placeholder="Write something..."
        defaultValue={item.content}
        onChange={(e) => onChange({ content: e.target.value })}
        className="font-serif text-lg leading-relaxed text-text tracking-wide"
      />
    </div>
  );
}

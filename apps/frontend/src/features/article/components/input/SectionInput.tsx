"use client";

import { Section as SectionType } from "@pc-builder/shared/article";
import React from "react";

import { AutoGrowingTextArea } from "@/ui/Input";
import { RowWrapper } from "@/ui/Layout/FlexWrapper";

interface SectionInputProps {
  content: SectionType;
  prefix?: string;
  onChangeTitle: (val: string) => void;
}

export function SectionInput({ content, prefix, onChangeTitle }: SectionInputProps) {
  return (
    <div className="flex flex-col gap-2 w-full mt-4">
      <RowWrapper className="w-full items-center gap-3">
        {prefix && (
          <span className="text-sm font-bold text-accent-link bg-accent/10 px-2 py-0.5 rounded-lg select-none">
            {prefix}
          </span>
        )}
        <AutoGrowingTextArea
          placeholder="Heading Section title..."
          defaultValue={content.title}
          onChange={(e) => onChangeTitle(e.target.value)}
          className="font-sans text-xl md:text-2xl font-bold text-text tracking-tight pb-1 border-b border-border"
        />
      </RowWrapper>
    </div>
  );
}

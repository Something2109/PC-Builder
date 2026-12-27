"use client";

import { ContentName } from "@pc-builder/shared/article";
import React from "react";

import { AutoGrowingTextArea } from "@/ui/Input";
import { RowWrapper } from "@/ui/Layout/FlexWrapper";

import { BlockInputProps } from "./types";

export function SectionInput({ item, onChange }: BlockInputProps<ContentName.Section>) {
  return (
    <div className="flex flex-col gap-2 w-full mt-4">
      <RowWrapper className="w-full items-center gap-3">
        <AutoGrowingTextArea
          placeholder="Heading Section title..."
          defaultValue={item.title}
          onChange={(e) => onChange({ title: e.target.value })}
          className="font-sans text-xl md:text-2xl font-bold text-text tracking-tight pb-1 border-b border-border"
        />
      </RowWrapper>
    </div>
  );
}

"use client";

import { List as ListType } from "@pc-builder/shared/article";
import React from "react";

import { RowWrapper } from "@/ui/Layout/FlexWrapper";

interface ListInputProps {
  content: ListType;
  onChangeSymbol: (val: string) => void;
}

export function ListInput({ content, onChangeSymbol }: ListInputProps) {
  return (
    <div className="flex flex-col gap-2 w-full border border-border rounded-xl p-3 my-2 bg-well">
      <RowWrapper className="items-center gap-2 text-sm text-muted mb-2">
        <span>List Type / Bullet Symbol:</span>
        <input
          type="text"
          maxLength={3}
          defaultValue={content.symbol}
          onChange={(e) => onChangeSymbol(e.target.value)}
          className="w-10 bg-card border border-border rounded px-1.5 py-0.5 text-center font-bold text-text focus:outline-none"
        />
      </RowWrapper>
    </div>
  );
}

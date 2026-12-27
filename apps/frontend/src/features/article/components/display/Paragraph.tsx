import { Paragraph as ParagraphType } from "@pc-builder/shared/article";

import { RowWrapper } from "@/ui/Layout/FlexWrapper";

import { ContentProps } from "../utils";
import { InlineText } from "./InlineText";

export function Paragraph({ content, prefix }: ContentProps<ParagraphType>) {
  const paragraph = (
    <p className="font-serif text-lg leading-relaxed text-text tracking-wide whitespace-pre-wrap">
      <InlineText text={content.content} />
    </p>
  );
  return prefix ? (
    <RowWrapper className="gap-2 items-start py-0.5">
      <span className="font-serif text-lg text-accent-link font-bold select-none min-w-[20px]">
        {prefix}
      </span>
      {paragraph}
    </RowWrapper>
  ) : (
    <div className="py-1">{paragraph}</div>
  );
}

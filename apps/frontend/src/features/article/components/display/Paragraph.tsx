import { Paragraph as ParagraphType } from "@pc-builder/shared/article";

import { RowWrapper } from "@/ui/Layout/FlexWrapper";

import { ContentProps } from "../utils";
import { Markdown } from "./Markdown";

export function Paragraph({ content, prefix }: ContentProps<ParagraphType>) {
  const text = <Markdown id={content.id} text={content.content} />;

  return prefix ? (
    <RowWrapper className="gap-2 items-start py-0.5">
      <span className="font-serif text-lg text-accent-link font-bold select-none min-w-[20px]">
        {prefix}
      </span>
      {text}
    </RowWrapper>
  ) : (
    <div className="py-1">{text}</div>
  );
}

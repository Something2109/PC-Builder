import type { ArticleTreeItemData } from "../../utils/articleTreeMapper";
import type { ContentName } from "@pc-builder/shared/article";

type BlockItem<T extends ContentName> = Extract<ArticleTreeItemData, { type: T }>;

export type BlockInputProps<T extends ContentName> = Readonly<{
  item: BlockItem<T>;
  /** Changes the given fields only: the others can change while a picture is sent. */
  onChange: (changes: Partial<Omit<BlockItem<T>, "type">>) => void;
}>;

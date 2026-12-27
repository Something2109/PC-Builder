import type { BlockInputProps } from "./types";
import type { ComponentType } from "react";

import { ContentName } from "@pc-builder/shared/article";

import { ImageInput } from "./ImageInput";
import { ListInput } from "./ListInput";
import { ParagraphInput } from "./ParagraphInput";
import { SectionInput } from "./SectionInput";

type BlockInputDefinition<T extends ContentName> = Readonly<{
  icon: string;
  /** In the buttons under the article, and in the menu of a block. */
  label: string;
  menuLabel: string;
  Input: ComponentType<BlockInputProps<T>>;
}>;

/** How each type of block is added and written, in the order of the menus. */
export const BLOCKS: { readonly [T in ContentName]: BlockInputDefinition<T> } = {
  [ContentName.Paragraph]: {
    icon: "✏️",
    label: "Paragraph",
    menuLabel: "Paragraph",
    Input: ParagraphInput,
  },
  [ContentName.Section]: {
    icon: "#",
    label: "Section",
    menuLabel: "Section Heading",
    Input: SectionInput,
  },
  [ContentName.List]: { icon: "•", label: "List", menuLabel: "Bullet List", Input: ListInput },
  [ContentName.Image]: { icon: "🖼️", label: "Image", menuLabel: "Image Block", Input: ImageInput },
};

export const BLOCK_TYPES = Object.keys(BLOCKS) as ContentName[];

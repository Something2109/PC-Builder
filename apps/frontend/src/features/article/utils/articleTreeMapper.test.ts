import {
  ArticleDtoSchema,
  Content,
  ContentName,
  createBlock,
  isContainer,
  isContainerBlock,
} from "@pc-builder/shared/article";
import { describe, expect, it } from "vitest";

import { GenericItemTreeStore } from "@/utils/tree";

import {
  ArticleTreeItemData,
  mapContentToTreeNodes,
  mapTreeNodesToContent,
} from "./articleTreeMapper";

const TYPES = Object.values(ContentName);

const open = (content: Content[]) =>
  new GenericItemTreeStore<ArticleTreeItemData>(mapContentToTreeNodes(content));
const save = (store: GenericItemTreeStore<ArticleTreeItemData>) =>
  mapTreeNodesToContent(store.tree.children);

const text = (id: string, content = id): Content => ({ id, type: ContentName.Paragraph, content });

const idsOf = (blocks: Content[]): string[] =>
  blocks.flatMap((block) => [block.id, ...(isContainerBlock(block) ? idsOf(block.content) : [])]);

describe("opening and saving an article", () => {
  it.each(TYPES)("keeps a block of the type %s, and what is in it", (type) => {
    const block = createBlock(type);
    // Every type inside of it, and a text two levels deep
    if (isContainerBlock(block)) {
      block.content = TYPES.map((inner) => {
        const child = createBlock(inner);
        if (isContainerBlock(child)) child.content = [text(`in ${inner}`)];
        return child;
      });
    }
    const content = [text("before"), block, text("after")];

    expect(save(open(content))).toEqual(content);
    expect(ArticleDtoSchema.parse({ title: "Title", standfirst: "", content }).content).toEqual(
      content
    );
  });

  it.each(TYPES.filter(isContainer))("saves what is added to a %s", (type) => {
    const store = open([{ ...createBlock(type), id: "parent" }]);
    store.addNode(mapContentToTreeNodes([text("added")])[0], "parent");

    expect(save(store)).toMatchObject([{ id: "parent", content: [text("added")] }]);
  });

  it("keeps the blocks of an old article which have the same id", () => {
    const section = createBlock(ContentName.Section);
    if (isContainerBlock(section)) section.content = [text("a", "third")];
    const saved = save(open([text("a", "first"), text("a", "second"), section]));

    expect(saved).toMatchObject([
      { id: "a", content: "first" },
      { content: "second" },
      { content: [{ content: "third" }] },
    ]);
    expect(new Set(idsOf(saved)).size).toBe(4);
  });
});

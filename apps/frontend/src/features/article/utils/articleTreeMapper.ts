import {
  Container,
  Content,
  generateId,
  isContainer,
  isContainerBlock,
} from "@pc-builder/shared/article";

import { GenericItemTreeNode } from "../../../utils/tree";

type ItemOf<Block> = Block extends Container ? Omit<Block, "id" | "content"> : Omit<Block, "id">;

/** What a block holds, without its id and the blocks in it, which are the ones of its node. */
export type ArticleTreeItemData = ItemOf<Content>;

export function mapContentToTreeNodes(
  contents: Content[],
  ids = new Set<string>()
): GenericItemTreeNode<ArticleTreeItemData>[] {
  return contents.map((block) => {
    // The tree would lose one of two blocks with the same id
    const id = ids.has(block.id) ? generateId() : block.id;
    ids.add(id);

    if (isContainerBlock(block)) {
      const { id: _id, content, ...item } = block;
      return { id, name: block.type, item, children: mapContentToTreeNodes(content ?? [], ids) };
    }

    const { id: _id, ...item } = block;
    return { id, name: block.type, item, children: [] };
  });
}

export function mapTreeNodesToContent(
  nodes: GenericItemTreeNode<ArticleTreeItemData>[]
): Content[] {
  return nodes.map(({ id, item, children }) => {
    const block = { id, ...item! };
    return (
      isContainer(block.type) ? { ...block, content: mapTreeNodesToContent(children) } : block
    ) as Content;
  });
}

import { Article, Content, ContentName, isContainerBlock } from "@pc-builder/shared/article";

function findPicture(contents: Content[]): string | undefined {
  for (const block of contents) {
    const src =
      block.type === ContentName.Image
        ? block.src
        : isContainerBlock(block) && findPicture(block.content);
    if (src) return src;
  }
}

/** The picture of a shared link: the cover, or the first picture when the cover is a color. */
export function getShareImage({ cover, content }: Pick<Article, "cover" | "content">) {
  return cover && !cover.startsWith("linear-gradient") ? cover : findPicture(content);
}

import { Content, ContentName } from "@pc-builder/shared/article";
import { expect, it } from "vitest";

import { getShareImage } from "./shareImage";

const image = (src: string): Content => ({ id: src, type: ContentName.Image, src, caption: "" });
const section = (...content: Content[]): Content => ({
  ...{ id: "s", type: ContentName.Section, title: "Title", content },
});

it.each<[string, string | undefined, Content[], string | undefined]>([
  ["the cover", "/cdn/a.webp", [image("/cdn/b.webp")], "/cdn/a.webp"],
  [
    "the first picture for a cover which is a color",
    "linear-gradient(red, blue)",
    [section(image(""), image("/cdn/b.webp"))],
    "/cdn/b.webp",
  ],
  ["the first picture without a cover", undefined, [image("/cdn/b.webp")], "/cdn/b.webp"],
  ["nothing without a picture", undefined, [section()], undefined],
])("gives %s", (_, cover, content, expected) => {
  expect(getShareImage({ cover, content })).toBe(expected);
});

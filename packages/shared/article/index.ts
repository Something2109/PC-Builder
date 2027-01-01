import { z } from "zod";

import { Primitive } from "../interface";

export enum ContentName {
  Paragraph = "paragraph",
  Image = "image",
  List = "list",
  Section = "section",
}

export enum ArticleStatus {
  Draft = "draft",
  Published = "published",
  Archived = "archived",
}

export function generateId(): string {
  return Math.random().toString(36).substring(2, 9);
}

export function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // Remove accents
    .replace(/đ/g, "d") // A letter of its own, not an accent
    .replace(/\s+/g, "-") // Replace spaces with -
    .replace(/[^\w\-]+/g, "") // Remove all non-word chars
    .replace(/\-\-+/g, "-") // Replace multiple - with single -
    .replace(/^-+/, "") // Trim - from start
    .replace(/-+$/, ""); // Trim - from end
}

export const IdSchema = z.preprocess(
  (val) => (typeof val === "string" && val.trim() ? val : generateId()),
  z.string()
);

export const BaseContentSchema = z.object({
  id: IdSchema,
  type: z.enum(ContentName),
});

/** Any block. Its type picks the schema, so that an error names the field which is wrong. */
export const Content: z.ZodType<Content, z.ZodType, any> = z.lazy(() =>
  z.discriminatedUnion(
    "type",
    Object.values(Blocks).map(({ schema }) => schema) as unknown as [typeof Paragraph]
  )
);

export const ContentArray: z.ZodType<Content[], z.ZodType, any> = z.lazy(() => Content.array());

export type Section = {
  id: string;
  type: ContentName.Section;
  title: string;
  content: Content[];
};

export const Section: z.ZodType<Section, z.ZodType, any> = BaseContentSchema.extend({
  type: z.literal(ContentName.Section),
  title: Primitive.String,
  content: ContentArray,
});

const DEFAULT_SYMBOL = "•";

export type List = {
  id: string;
  type: ContentName.List;
  symbol: string;
  content: Content[];
};

export const List: z.ZodType<List, z.ZodType, any> = BaseContentSchema.extend({
  type: z.literal(ContentName.List),
  symbol: Primitive.String.transform((symbol) => symbol || DEFAULT_SYMBOL),
  content: ContentArray,
});

export type Image = z.infer<typeof Image>;

export const Image = BaseContentSchema.extend({
  type: z.literal(ContentName.Image),
  src: Primitive.String,
  alt: Primitive.String.optional(),
  caption: Primitive.String,
});

export type Paragraph = z.infer<typeof Paragraph>;

export const Paragraph = BaseContentSchema.extend({
  type: z.literal(ContentName.Paragraph),
  content: Primitive.String,
});

export type Content = Paragraph | Image | List | Section;

/** The blocks which hold others. */
export type Container = Extract<Content, { content: Content[] }>;

type BlockDefinition<T extends ContentName> = Readonly<{
  schema: z.ZodType;
  /** What a new block holds. With a list as its `content`, the block holds others. */
  empty: Omit<Extract<Content, { type: T }>, "id" | "type">;
}>;

/**
 * Every type of block. A new one is declared here, and in the `BLOCKS` (its input) and the
 * `Components` (its display) of the frontend: the type check asks for both.
 */
export const Blocks: { readonly [T in ContentName]: BlockDefinition<T> } = {
  [ContentName.Paragraph]: { schema: Paragraph, empty: { content: "" } },
  [ContentName.Section]: { schema: Section, empty: { title: "", content: [] } },
  [ContentName.List]: { schema: List, empty: { symbol: DEFAULT_SYMBOL, content: [] } },
  [ContentName.Image]: { schema: Image, empty: { src: "", caption: "" } },
};

/** Whether the blocks of this type hold others. */
export function isContainer(type: ContentName): boolean {
  const { empty } = Blocks[type];
  return "content" in empty && Array.isArray(empty.content);
}

export const isContainerBlock = (block: Content): block is Container => isContainer(block.type);

/** A new block, with nothing in it. */
export function createBlock(type: ContentName): Content {
  return { id: generateId(), type, ...structuredClone(Blocks[type].empty) } as Content;
}

/** The blocks to save. The editor finds a block by its id: of two with the same one, it loses one. */
const UniqueContentArray = ContentArray.superRefine((contents, ctx) => {
  const ids = new Set<string>();
  const check = (blocks: Content[], path: (string | number)[]) =>
    blocks.forEach((block, index) => {
      if (ids.has(block.id)) {
        ctx.addIssue({
          code: "custom",
          path: [...path, index, "id"],
          message: `Two blocks have the id "${block.id}"`,
        });
      }
      ids.add(block.id);
      if (isContainerBlock(block)) check(block.content, [...path, index, "content"]);
    });
  check(contents, []);
});

export const MAX_TAGS = 10;
export const MAX_TAG_LENGTH = 30;

export type NameCount = {
  name: string;
  count: number;
};

/** Normalise a tag: NFC, lower case, single spaces, trimmed. */
export function normalizeTag(text: string): string {
  return text.normalize("NFC").toLowerCase().trim().replace(/\s+/g, " ");
}

export const TagArraySchema = z
  .array(z.string())
  .transform((tags) => [...new Set(tags.map(normalizeTag).filter(Boolean))])
  .pipe(
    z
      .array(
        z
          .string()
          .refine(
            (tag) => Array.from(tag).length <= MAX_TAG_LENGTH,
            `Tag must be at most ${MAX_TAG_LENGTH} characters`
          )
      )
      .max(MAX_TAGS, `At most ${MAX_TAGS} tags`)
  )
  .default([]);

export const ArticleBasicInfoSchema = z.object({
  title: Primitive.String.min(3, "Title must be at least 3 characters"),
  standfirst: Primitive.String,
  cover: z.string().optional(),
  icon: z.string().optional(),
  topic: z.array(z.string()).default([]),
  part: z.array(z.string()).default([]),
  tag: TagArraySchema,
});

export type ArticleBasicInfo = z.infer<typeof ArticleBasicInfoSchema>;

export const Article = ArticleBasicInfoSchema.extend({
  status: z.enum(ArticleStatus).default(ArticleStatus.Draft),
  content: ContentArray,

  id: Primitive.String,
  slug: z.string().min(3),
  author: Primitive.String,
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date().optional(),
  publishedAt: z.coerce.date().nullable().optional(),
  views: z.number().default(0),
});

export type Article = z.infer<typeof Article>;

export const Summary = Article.omit({ content: true });

export type Summary = z.infer<typeof Summary>;

export const ArticleDtoSchema = ArticleBasicInfoSchema.extend({
  content: UniqueContentArray,
  status: z.enum(ArticleStatus).default(ArticleStatus.Draft),
});

export type ArticleDto = z.infer<typeof ArticleDtoSchema>;

/** The changes of an article. */
export const ArticleUpdateSchema = ArticleDtoSchema.extend({
  /** When the article which was changed had been saved: a later one must not be overwritten. */
  updatedAt: z.coerce.date().optional(),
});

export type ArticleUpdate = z.infer<typeof ArticleUpdateSchema>;

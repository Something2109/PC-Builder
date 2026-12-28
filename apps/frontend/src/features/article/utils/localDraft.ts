import { ArticleBasicInfoSchema, Content, ContentArray } from "@pc-builder/shared/article";
import { z } from "zod";

/** What was written but not saved yet. It can still miss a title. */
const LocalDraft = z.object({
  info: ArticleBasicInfoSchema.extend({ title: z.string() }),
  content: ContentArray as z.ZodType<Content[]>,
  savedAt: z.coerce.date(),
  /** When the article had been saved, which these changes are made to. */
  updatedAt: z.coerce.date().optional(),
});

export type LocalDraft = z.infer<typeof LocalDraft>;

const keyOf = (userId: string, articleId: string) =>
  `pc-builder:article-draft:${userId}:${articleId || "new"}`;

/** Read the changes kept in this browser, or null without any which can be read. */
export function loadLocalDraft(userId: string, articleId: string): LocalDraft | null {
  try {
    const text = localStorage.getItem(keyOf(userId, articleId));
    return text ? (LocalDraft.safeParse(JSON.parse(text)).data ?? null) : null;
  } catch {
    return null;
  }
}

/** @returns Whether the browser kept it: it can be full, or refuse. */
export function storeLocalDraft(userId: string, articleId: string, draft: LocalDraft): boolean {
  try {
    localStorage.setItem(keyOf(userId, articleId), JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
}

export function clearLocalDraft(userId: string, articleId: string) {
  try {
    localStorage.removeItem(keyOf(userId, articleId));
  } catch {}
}

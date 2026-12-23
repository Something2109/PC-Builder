import { z } from "zod";

import { apiPath } from "../backend/client";
import { defineTool } from "./define";
import { DEFAULT_PAGE_LIMIT, PaginationShape, ProductSchema } from "./schemas";

export const listArticles = defineTool({
  name: "list_articles",
  title: "List articles",
  description:
    "List the published guides and articles, newest first unless sorted otherwise, " +
    "optionally about one product category or topic. Returns summaries; read one with get_article.",
  inputSchema: z.object({
    part: ProductSchema.optional().describe("Only articles about this product category"),
    topic: z.string().min(1).optional().describe("Only articles with this topic"),
    sort_key: z.string().min(1).optional().describe("Field to sort by, such as publishedAt"),
    sort_order: z.enum(["asc", "desc"]).optional().describe("Sort direction"),
    ...PaginationShape,
  }),
  handler: ({ part, topic, sort_key, sort_order, page, limit }, { backend }) =>
    backend.get(apiPath("article"), {
      // Only published articles: drafts are not for readers.
      status: "published",
      part,
      topic,
      sort_key,
      sort_order,
      page,
      limit: limit ?? DEFAULT_PAGE_LIMIT,
    }),
});

export const getArticle = defineTool({
  name: "get_article",
  title: "Get article",
  description: "Read a published article in full.",
  inputSchema: z.object({
    id: z.string().min(1).describe("The article's ID or slug, from list_articles"),
  }),
  handler: ({ id }, { backend }) => backend.get(apiPath("article", id)),
});

export const articleTools = [listArticles, getArticle];

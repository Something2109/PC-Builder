import { ArgumentMetadata, PipeTransform } from "@nestjs/common";
import * as API from "@pc-builder/shared/API";
import { ArticleStatus, MAX_TAGS, normalizeTag } from "@pc-builder/shared/article";
import { Products } from "@pc-builder/shared/part";

export type ArticleFilter = {
  part?: Products;
  topic?: string[];
  tag?: string[];
  status?: ArticleStatus;
  /** The words to find in the title, standfirst or tags. */
  q?: string;
};

/** The longest search, in characters. */
const MAX_SEARCH_LENGTH = 200;

/** The most values kept for a repeated topic filter. */
const MAX_TOPICS = 10;

export function toSearch(text: string): string {
  // By characters: a cut by index can leave half of an emoji
  return Array.from(text.trim()).slice(0, MAX_SEARCH_LENGTH).join("").trim();
}

export class QueryFilterPipe implements PipeTransform {
  transform(
    value: Record<string, string | string[]>,
    _metadata: ArgumentMetadata
  ): ArticleFilter & API.PageOptions {
    const criteria: ArticleFilter = {};

    const topic = this.toList(value["topic"], (item) => item.trim(), MAX_TOPICS);
    if (topic) criteria.topic = topic;

    const tag = this.toList(value["tag"], normalizeTag, MAX_TAGS);
    if (tag) criteria.tag = tag;

    const status = this.check(value["status"], Object.values(ArticleStatus));
    if (status) criteria.status = status;

    const part = this.check(value["part"], Object.values(Products));
    if (part) criteria.part = part;

    const q = typeof value["q"] === "string" ? toSearch(value["q"]) : "";
    if (q) criteria.q = q;

    const pageOptions = API.toPageOptions(value);

    return { ...criteria, ...pageOptions };
  }

  private toList(
    value: string | string[] | undefined,
    normalize: (item: string) => string,
    max: number
  ): string[] | null {
    if (!value) return null;

    const items = (Array.isArray(value) ? value : [value])
      .filter((item): item is string => typeof item === "string")
      .map(normalize)
      .filter(Boolean);
    const unique = [...new Set(items)].slice(0, max);

    return unique.length > 0 ? unique : null;
  }

  private check<T>(value: string | string[], list: T[]): T | null {
    if (!value) return null;

    const arr = [value].flat(1);

    for (let i = 0; i < arr.length; i++) {
      if (list.includes(arr[i] as T)) return arr[i] as T;
    }

    return null;
  }
}

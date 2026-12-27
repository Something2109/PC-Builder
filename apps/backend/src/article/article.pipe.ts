import { ArgumentMetadata, PipeTransform } from "@nestjs/common";
import * as API from "@pc-builder/shared/API";
import { ArticleStatus } from "@pc-builder/shared/article";
import { Products } from "@pc-builder/shared/part";

export type ArticleFilter = {
  part?: Products;
  topic?: string;
  status?: ArticleStatus;
  /** The words to find in the title or the standfirst. */
  q?: string;
};

/** The longest search, in characters. */
const MAX_SEARCH_LENGTH = 200;

export class QueryFilterPipe implements PipeTransform {
  transform(
    value: Record<string, string | string[]>,
    _metadata: ArgumentMetadata
  ): ArticleFilter & API.PageOptions {
    const criteria: ArticleFilter = {};

    const topic = typeof value["topic"] === "string" ? value["topic"] : null;
    if (topic) criteria.topic = topic;

    const status = this.check(value["status"], Object.values(ArticleStatus));
    if (status) criteria.status = status;

    const part = this.check(value["part"], Object.values(Products));
    if (part) criteria.part = part;

    const q = typeof value["q"] === "string" ? this.toSearch(value["q"]) : "";
    if (q) criteria.q = q;

    const pageOptions = API.toPageOptions(value);

    return { ...criteria, ...pageOptions };
  }

  private toSearch(text: string): string {
    // By characters: a cut by index can leave half of an emoji
    return Array.from(text.trim()).slice(0, MAX_SEARCH_LENGTH).join("").trim();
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

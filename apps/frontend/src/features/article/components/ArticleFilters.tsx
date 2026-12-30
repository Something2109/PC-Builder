"use client";

import { MAX_TAGS } from "@pc-builder/shared/article";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useT } from "@/i18n/client";
import { MultiSelect } from "@/ui/Input";
import { DEFAULT_PAGE_SIZE } from "@/utils/paging";
import { isTopic, Topics } from "@/utils/topics";

import { useArticleTags } from "../hooks/useArticleTags";
import { useArticleTopics } from "../hooks/useArticleTopics";

export interface ArticleFiltersProps {
  topics: string[];
  tags: string[];
  q?: string;
  limit?: number;
}

function buildFilterHref({
  topics,
  tags,
  q,
  limit,
}: {
  topics: string[];
  tags: string[];
  q?: string;
  limit?: number;
}) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  for (const topic of topics) params.append("topic", topic);
  for (const tag of tags) params.append("tag", tag);
  if (limit && limit !== DEFAULT_PAGE_SIZE) params.set("limit", String(limit));
  const search = params.toString();
  return search ? `/article?${search}` : "/article";
}

export function ArticleFilters({ topics, tags, q, limit }: Readonly<ArticleFiltersProps>) {
  const t = useT("article");
  const router = useRouter();
  const [topicsOpen, setTopicsOpen] = useState(false);
  const [tagsOpen, setTagsOpen] = useState(false);
  const [tagSearch, setTagSearch] = useState("");

  const topicQuery = useArticleTopics(topicsOpen);
  const tagQuery = useArticleTags(tagSearch, tagsOpen);

  const topicCounts = new Map((topicQuery.data ?? []).map(({ name, count }) => [name, count]));
  const topicOptions = Topics.map((topic) => ({
    value: topic,
    label: t(topic),
    count: topicCounts.get(topic),
  }));

  const extraTopics = topics
    .filter((topic) => !isTopic(topic))
    .map((topic) => ({ value: topic, label: topic }));

  const tagOptions = (tagQuery.data ?? []).map(({ name, count }) => ({
    value: name,
    label: name,
    count,
  }));

  const tagEmptyMessage = tagQuery.isError
    ? t("tagsLoadError")
    : tagQuery.isLoading
      ? t("loadingTags")
      : t("noTags");

  const hasFilters = topics.length > 0 || tags.length > 0 || Boolean(q);

  return (
    <div className="surface p-4 space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <MultiSelect
          label={t("filterTopic")}
          options={[...topicOptions, ...extraTopics]}
          value={topics}
          onChange={(nextTopics) =>
            router.push(buildFilterHref({ topics: nextTopics, tags, q, limit }))
          }
          max={MAX_TAGS}
          onOpen={() => setTopicsOpen(true)}
          placeholder={t("filterTopicPlaceholder")}
          removeLabel={(value) => t("removeFilter", { value })}
        />

        <MultiSelect
          label={t("filterTag")}
          options={tagOptions}
          value={tags}
          onChange={(nextTags) =>
            router.push(buildFilterHref({ topics, tags: nextTags, q, limit }))
          }
          max={MAX_TAGS}
          onOpen={() => setTagsOpen(true)}
          onSearch={setTagSearch}
          placeholder={t("filterTagPlaceholder")}
          emptyMessage={tagEmptyMessage}
          removeLabel={(value) => t("removeFilter", { value })}
        />
      </div>

      {hasFilters && (
        <div className="flex justify-end">
          <Link
            href="/article"
            className="inline-flex items-center min-h-9 pointer-coarse:min-h-11 px-3 text-sm font-semibold text-accent-link hover:underline"
          >
            {t("clearFilters")}
          </Link>
        </div>
      )}
    </div>
  );
}

"use client";

import { Article, Content, ContentName, isContainerBlock } from "@pc-builder/shared/article";
import { EditorRoles } from "@pc-builder/shared/user";
import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";

import { Guard } from "@/features/auth";
import { useLocale, useT } from "@/i18n/client";
import axiosInstance from "@/lib/axios";
import { mergeClass } from "@/ui/mergeClass";
import { isTopic } from "@/utils/topics";

import { Cover } from "./display/Cover";
import { List } from "./display/List";
import { Paragraph } from "./display/Paragraph";
import { Picture } from "./display/Picture";
import { Section } from "./display/Section";

const Components = {
  [ContentName.Paragraph]: Paragraph,
  [ContentName.Section]: Section,
  [ContentName.Image]: Picture,
  [ContentName.List]: List,
} satisfies Record<ContentName, unknown>;

function ContentListComponent({
  contents,
  prefix,
  parent,
}: {
  contents: Content[];
  prefix?: string;
  parent: ContentName;
}) {
  let sectionCount = 1;
  return contents.map((content, index) => {
    const Component = Components[content.type];

    let sectionPrefix = undefined;
    if (parent === ContentName.List) {
      sectionPrefix = prefix;
    } else if (content.type === ContentName.Section) {
      sectionPrefix = `${prefix ?? ""}${sectionCount++}.`;
    }

    return (
      <Component
        content={content as never}
        prefix={sectionPrefix}
        key={content.id || `${content.type}-${index}`}
      >
        {isContainerBlock(content) && (
          <ContentListComponent
            parent={content.type}
            contents={content.content}
            prefix={content.type === ContentName.List ? content.symbol : sectionPrefix}
          />
        )}
      </Component>
    );
  });
}

function calculateReadingTime(contents: Content[]): number {
  let words = 0;
  function count(items: Content[]) {
    for (const item of items) {
      if (item.type === ContentName.Paragraph) {
        words += item.content.split(/\s+/).length;
      } else if (item.type === ContentName.Section) {
        words += item.title.split(/\s+/).length;
      }
      if (isContainerBlock(item)) count(item.content);
    }
  }
  count(contents);
  return Math.max(1, Math.ceil(words / 200));
}

function extractSections(
  contents: Content[],
  depth = 0
): { id: string; title: string; depth: number }[] {
  let sections: { id: string; title: string; depth: number }[] = [];
  for (const item of contents) {
    if (item.type === ContentName.Section) {
      sections.push({ id: item.id, title: item.title, depth });
      if (item.content) {
        sections = [...sections, ...extractSections(item.content, depth + 1)];
      }
    }
  }
  return sections;
}

function ArticleComponent({ article }: { article: Article }) {
  const t = useT("article");
  const locale = useLocale();
  const router = useRouter();
  const [activeSectionId, setActiveSectionId] = useState<string>("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);

  const sections = extractSections(article.content);
  const readingTime = calculateReadingTime(article.content);

  // Scroll Spy Observer to track active section in viewport
  useEffect(() => {
    if (sections.length === 0) return;

    const elements = sections
      .map((sec) => document.getElementById(sec.id))
      .filter(Boolean) as HTMLElement[];

    const handleIntersect = (entries: IntersectionObserverEntry[]) => {
      const visible = entries.filter((entry) => entry.isIntersecting);
      if (visible.length > 0) {
        // Use the first visible section
        setActiveSectionId(visible[0].target.id);
      }
    };

    const observerOptions = {
      root: null,
      rootMargin: "-10% 0px -75% 0px", // triggers when heading is in top-quarter of viewport
      threshold: 0,
    };

    const observer = new IntersectionObserver(handleIntersect, observerOptions);
    elements.forEach((el) => observer.observe(el));

    return () => {
      observer.disconnect();
    };
  }, [article.content, sections]);

  // Handle Publish Action
  const handlePublish = async () => {
    if (isPublishing) return;
    setIsPublishing(true);
    try {
      await axiosInstance.post(`/article/${article.id}/publish`);
      router.refresh();
    } catch (error) {
      console.error("Failed to publish article:", error);
      alert("Failed to publish article. Please try again.");
    } finally {
      setIsPublishing(false);
    }
  };

  // Handle Delete Action
  const handleDelete = async () => {
    if (isDeleting) return;
    if (!confirm("Are you sure you want to delete this article?")) return;
    setIsDeleting(true);
    try {
      await axiosInstance.delete(`/article/${article.id}`);
      router.push("/article");
      router.refresh();
    } catch (error) {
      console.error("Failed to delete article:", error);
      alert("Failed to delete article. Please try again.");
      setIsDeleting(false);
    }
  };

  const formattedDate = new Date(article.publishedAt ?? article.createdAt).toLocaleDateString(
    locale,
    {
      year: "numeric",
      month: "long",
      day: "numeric",
    }
  );

  return (
    <article className="w-full max-w-6xl mx-auto my-6 px-1 md:px-4">
      {/* Cover Header */}
      <div className="relative w-full h-50 md:h-75 group">
        {/* Only the cover is cut at the round corners: the icon goes over its edge. */}
        <div className="relative w-full h-full rounded-3xl overflow-hidden shadow-md">
          {article.cover ? (
            <Cover
              cover={article.cover}
              alt={t("cover")}
              className="transition-transform duration-700 group-hover:scale-105"
            />
          ) : (
            <div className="w-full h-full bg-accent flex items-center justify-center">
              <span className="text-on-accent font-mono tracking-widest text-sm select-none">
                PC BUILDER HUB
              </span>
            </div>
          )}
        </div>

        {/* Page Icon (Emoji Overlay) */}
        {article.icon && (
          <div className="absolute -bottom-10 left-6 md:left-12 flex items-center justify-center text-5xl md:text-6xl bg-card border-4 border-card rounded-full w-20 h-20 md:w-24 md:h-24 shadow-lg select-none hover:rotate-6 transition-transform">
            {article.icon}
          </div>
        )}
      </div>

      {/* Main Container */}
      <div className={mergeClass("pt-16 pb-6 px-4 md:px-12", !article.icon ? "pt-8" : "")}>
        {/* Breadcrumb / Topic Badge */}
        <div className="flex flex-wrap items-center gap-2 mb-4 text-sm font-semibold text-muted">
          {article.topic &&
            article.topic.map((topic) => (
              <span
                key={topic}
                className="px-3 py-1 bg-well text-muted rounded-full capitalize lang-vi:normal-case"
              >
                {isTopic(topic) ? t(topic) : topic}
              </span>
            ))}
          {article.part &&
            article.part.map((p) => (
              <React.Fragment key={p}>
                <span>/</span>
                <span className="px-3 py-1 bg-accent/10 text-accent-link rounded-full">{p}</span>
              </React.Fragment>
            ))}

          {/* Status Badge */}
          {article.status !== "published" && (
            <span
              className={mergeClass(
                "ml-auto px-2.5 py-0.5 text-sm font-bold rounded-full border",
                article.status === "draft"
                  ? "bg-warning/10 text-warning border-warning/30"
                  : "bg-danger/10 text-danger border-danger/30"
              )}
            >
              {article.status}
            </span>
          )}
        </div>

        {/* Title & Standfirst */}
        <h1 className="font-sans text-3xl md:text-5xl font-black text-text tracking-tight leading-tight mb-4">
          {article.title}
        </h1>
        {article.standfirst && (
          <p className="font-serif text-lg md:text-xl text-muted leading-relaxed italic border-l-4 border-border pl-4 mb-8">
            {article.standfirst}
          </p>
        )}

        {/* Horizontal Divider */}
        <hr className="border-border mb-8" />

        {/* Dynamic Grid Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 md:gap-12">
          {/* Left Column: Article Body Content */}
          <div className="lg:col-span-8 space-y-4">
            {article.content.length > 0 ? (
              <ContentListComponent parent={ContentName.Section} contents={article.content} />
            ) : (
              <div className="py-12 text-center text-muted">{t("empty")}</div>
            )}
          </div>

          {/* Right Column: Sticky Metadata Sidebar & TOC */}
          <div className="lg:col-span-4 space-y-8 lg:sticky lg:top-6 h-fit">
            {/* Meta Card */}
            <div className="bg-well backdrop-blur-sm border border-border rounded-2xl p-5 md:p-6 space-y-4">
              <h3 className="text-sm font-bold text-muted">{t("details")}</h3>

              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center text-accent-link font-bold select-none text-sm shadow-inner">
                  {article.author.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <p className="text-sm font-semibold text-text">{article.author}</p>
                  <p className="text-sm text-muted">{t("author")}</p>
                </div>
              </div>

              <div className="grid grid-cols-[repeat(auto-fit,minmax(7rem,1fr))] gap-4 pt-2 border-t border-border text-sm">
                <div>
                  <p className="text-muted">{t("publishedOn")}</p>
                  <p className="font-semibold text-text mt-0.5">{formattedDate}</p>
                </div>
                <div>
                  <p className="text-muted">{t("readTime")}</p>
                  <p className="font-semibold text-text mt-0.5">
                    {t("minutes", { minutes: readingTime })}
                  </p>
                </div>
                <div>
                  <p className="text-muted">{t("views")}</p>
                  <p className="font-semibold text-text mt-0.5">{article.views || 0}</p>
                </div>
                <div>
                  <p className="text-muted">{t("status")}</p>
                  <p className="font-semibold text-text mt-0.5 capitalize lang-vi:normal-case">
                    {article.status === "published" ? t("published") : article.status}
                  </p>
                </div>
              </div>

              {/* Admin Actions Panel */}
              <Guard roles={EditorRoles}>
                <div className="flex flex-col gap-2 pt-4 border-t border-border">
                  <Link
                    href={`/article/${article.id}/edit`}
                    className="flex justify-center items-center py-2 px-4 rounded-xl border border-border hover:border-accent hover:bg-accent-hover hover:text-on-accent transition-all font-semibold text-sm text-center text-text"
                  >
                    Edit Article
                  </Link>

                  {article.status === "draft" && (
                    <button
                      type="button"
                      disabled={isPublishing}
                      onClick={handlePublish}
                      className="flex justify-center items-center py-2 px-4 rounded-xl bg-success-solid hover:bg-success-solid text-on-accent font-semibold text-sm transition-colors text-center disabled:opacity-50"
                    >
                      {isPublishing ? "Publishing..." : "Publish Draft"}
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={isDeleting}
                    onClick={handleDelete}
                    className="flex justify-center items-center py-2 px-4 rounded-xl border border-danger/30 text-danger hover:bg-danger-solid hover:text-on-accent transition-all font-semibold text-sm text-center disabled:opacity-50"
                  >
                    {isDeleting ? "Deleting..." : "Delete Article"}
                  </button>
                </div>
              </Guard>
            </div>

            {/* Table of Contents Sidebar */}
            {sections.length > 0 && (
              <div className="hidden lg:block space-y-4">
                <h3 className="text-sm font-bold text-muted">{t("contents")}</h3>
                <nav className="flex flex-col border-l border-border">
                  {sections.map((sec) => (
                    <Link
                      key={sec.id}
                      href={`#${sec.id}`}
                      className={mergeClass(
                        "py-1.5 pr-4 pl-4 text-sm transition-all border-l-2 -ml-px",
                        `${sec.depth === 0 ? "font-semibold" : "pl-8 text-sm text-muted "} ${
                          activeSectionId === sec.id
                            ? "border-accent/30 text-accent-link font-bold"
                            : "border-transparent text-muted hover:text-text hover:border-border"
                        }`
                      )}
                    >
                      {sec.title}
                    </Link>
                  ))}
                </nav>
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

export { ArticleComponent };

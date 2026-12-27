import type { Components } from "react-markdown";

import Link from "next/link";
import { memo, useMemo } from "react";
import ReactMarkdown from "react-markdown";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";

import { mergeClass } from "@/ui/mergeClass";

import { isSafeHref } from "../../utils/inlineText";

const PLUGINS = [remarkGfm, remarkBreaks];

const STYLE = [
  "min-w-0 w-full space-y-3 font-serif text-lg leading-relaxed text-text tracking-wide break-words",
  "[&_ul]:list-disc [&_ol]:list-decimal [&_:is(ul,ol)]:pl-6 [&_.contains-task-list]:list-none [&_.contains-task-list]:pl-1",
  "[&_blockquote]:border-l-4 [&_blockquote]:border-border [&_blockquote]:pl-4 [&_blockquote]:text-muted",
  "[&_code]:font-mono [&_code]:text-[0.85em] [&_code]:bg-well [&_code]:rounded [&_code]:px-1 [&_code]:py-0.5",
  "[&_pre]:overflow-x-auto [&_pre]:bg-well [&_pre]:rounded-xl [&_pre]:p-4 [&_pre_code]:p-0",
  "[&_:is(th,td)]:border [&_:is(th,td)]:border-border [&_:is(th,td)]:px-3 [&_:is(th,td)]:py-1.5 [&_th]:bg-well",
  "[&_hr]:border-border",
].join(" ");

/** The title of a section is an h2, so what is written in it starts below. */
const heading = (Tag: "h3" | "h4" | "h5" | "h6", size: string, prefix: string) =>
  function Heading({ id, className, children }: React.ComponentProps<"h2">) {
    return (
      <Tag
        id={id && prefix + id}
        className={className ?? mergeClass("font-sans font-bold tracking-tight pt-2", size)}
      >
        {children}
      </Tag>
    );
  };

/** The ids of the notes are the same in every text: the prefix keeps them apart. */
const componentsFor = (prefix: string): Components => ({
  h1: heading("h3", "text-2xl", prefix),
  h2: heading("h4", "text-xl", prefix),
  h3: heading("h5", "text-lg", prefix),
  h4: heading("h6", "text-base", prefix),
  h5: heading("h6", "text-base", prefix),
  h6: heading("h6", "text-base", prefix),

  a({ node: _node, href, children, ...props }) {
    if (!href) return children;

    const describedBy = props["aria-describedby"];
    const linkProps = {
      ...props,
      href,
      "aria-describedby": describedBy && prefix + describedBy,
      className: "text-accent-link underline underline-offset-2 hover:no-underline",
    };
    return /^https?:/i.test(href) ? (
      <a {...linkProps} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    ) : (
      <Link {...linkProps}>{children}</Link>
    );
  },

  img({ src, alt, title }) {
    if (!src) return alt;
    // The address can be of any site, which next/image has to know before
     
    return <img src={src} alt={alt ?? ""} title={title} loading="lazy" className="rounded-xl" />;
  },

  table: ({ children }) => (
    <div className="overflow-x-auto">
      <table className="border-collapse text-base">{children}</table>
    </div>
  ),
});

/**
 * A text written in Markdown, with the tables, tasks and notes of GitHub. A new line stays one.
 * HTML is shown as it is written, and an address which is not safe is left out.
 */
export const Markdown = memo(function Markdown({ id, text }: { id: string; text: string }) {
  const prefix = `${id}-`;
  const components = useMemo(() => componentsFor(prefix), [prefix]);

  return (
    <div className={STYLE}>
      <ReactMarkdown
        remarkPlugins={PLUGINS}
        remarkRehypeOptions={{ clobberPrefix: prefix }}
        urlTransform={(url) => (isSafeHref(url) ? url : "")}
        components={components}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
});

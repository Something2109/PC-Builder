import Link from "next/link";
import { useRef } from "react";

import { useT } from "@/i18n/client";
import { mergeClass } from "@/ui/mergeClass";

export type ContentsSection = { id: string; title: string; depth: number };

type ContentsProps = { sections: ContentsSection[]; activeId: string };

function ContentsLinks({
  sections,
  activeId,
  linkClass = "",
  onFollow,
}: ContentsProps & { linkClass?: string; onFollow?: () => void }) {
  return (
    <nav className="flex flex-col border-l border-border">
      {sections.map((sec) => (
        <Link
          key={sec.id}
          href={`#${sec.id}`}
          onClick={onFollow}
          className={mergeClass(
            "py-1.5 pr-4 pl-4 text-sm transition-all border-l-2 -ml-px",
            `${sec.depth === 0 ? "font-semibold" : "pl-8 text-sm text-muted "} ${
              activeId === sec.id
                ? "border-accent/30 text-accent-link font-bold"
                : "border-transparent text-muted hover:text-text hover:border-border"
            } ${linkClass}`
          )}
        >
          {sec.title}
        </Link>
      ))}
    </nav>
  );
}

/** The table of contents beside the article, on large screens. */
export function Contents(props: ContentsProps) {
  const t = useT("article");

  return (
    <div className="hidden lg:block space-y-4">
      <h3 className="text-sm font-bold text-muted">{t("contents")}</h3>
      <ContentsLinks {...props} />
    </div>
  );
}

/** The table of contents above the article, folded, on small screens. */
export function FoldedContents(props: ContentsProps) {
  const t = useT("article");
  const details = useRef<HTMLDetailsElement>(null);

  // Left open, it would push the section away from the reader.
  const fold = () => {
    if (details.current) details.current.open = false;
  };

  return (
    <details ref={details} className="surface lg:hidden group">
      <summary className="flex items-center justify-between p-6 cursor-pointer list-none select-none">
        <h2 className="text-lg font-bold text-text">{t("contents")}</h2>
        <span
          aria-hidden
          className="text-muted transition-transform duration-200 group-open:rotate-180"
        >
          ▼
        </span>
      </summary>
      <div className="px-6 pb-6">
        <ContentsLinks {...props} linkClass="flex items-center min-h-11" onFollow={fold} />
      </div>
    </details>
  );
}

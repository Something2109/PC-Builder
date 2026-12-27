import Link from "next/link";
import { Fragment } from "react";

import { Inline, parseInline } from "../../utils/inlineText";

const LINK = "text-accent-link underline underline-offset-2 hover:no-underline break-words";

function Part({ part }: { part: Inline }) {
  if (typeof part === "string") return part;
  if ("bold" in part) return <strong className="font-bold">{draw(part.bold)}</strong>;

  const { href, text } = part;
  if (/^https?:/i.test(href)) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={LINK}>
        {draw(text)}
      </a>
    );
  }
  return (
    <Link href={href} className={LINK}>
      {draw(text)}
    </Link>
  );
}

const draw = (parts: Inline[]) =>
  parts.map((part, index) => (
    <Fragment key={index}>
      <Part part={part} />
    </Fragment>
  ));

/** A text with its bold parts and its links. */
export const InlineText = ({ text }: { text: string }) => <>{draw(parseInline(text))}</>;

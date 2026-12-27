"use client";

import { ContentName } from "@pc-builder/shared/article";
import { useRef } from "react";

import { AutoGrowingTextArea } from "@/ui/Input";

import { Edit, isSafeHref, linkTo, toggleMark } from "../../utils/inlineText";
import { BlockInputProps } from "./types";

type Change = (text: string, start: number, end: number) => Edit;

/** Changes the selected text, as if it was typed: the browser can undo it. */
function apply(textarea: HTMLTextAreaElement, change: Change) {
  const { value, selectionStart, selectionEnd } = textarea;
  const { from, to, insert, select } = change(value, selectionStart, selectionEnd);

  textarea.focus();
  textarea.setSelectionRange(from, to);
  if (!document.execCommand?.("insertText", false, insert)) {
    textarea.setRangeText(insert, from, to, "end");
    textarea.dispatchEvent(new Event("input", { bubbles: true }));
  }
  textarea.setSelectionRange(...select);
}

const TOOLS: { name: string; key: string; icon: React.ReactNode; change: Change }[] = [
  { name: "Bold", key: "b", icon: <b>B</b>, change: (...at) => toggleMark("**", ...at) },
  { name: "Italic", key: "i", icon: <i>I</i>, change: (...at) => toggleMark("_", ...at) },
  { name: "Link", key: "k", icon: "🔗", change: (...at) => linkTo(...at) },
];

export function ParagraphInput({ item, onChange }: BlockInputProps<ContentName.Paragraph>) {
  const box = useRef<HTMLDivElement>(null);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey) return;
    const tool = TOOLS.find(({ key }) => key === e.key.toLowerCase());
    if (!tool) return;
    e.preventDefault();
    apply(e.currentTarget, tool.change);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const { selectionStart, selectionEnd } = e.currentTarget;
    const href = e.clipboardData.getData("text/plain").trim();
    if (selectionStart === selectionEnd || !/^https?:/i.test(href) || !isSafeHref(href)) return;
    e.preventDefault();
    apply(e.currentTarget, (...at) => linkTo(...at, href));
  };

  return (
    <div ref={box} className="group/text relative w-full flex items-start gap-2">
      <AutoGrowingTextArea
        placeholder="Write something..."
        defaultValue={item.content}
        onChange={(e) => onChange({ content: e.target.value })}
        onKeyDown={handleKeyDown}
        onPaste={handlePaste}
        className="font-serif text-lg leading-relaxed text-text tracking-wide"
      />

      {/* Over the block above, so that the page does not move when a text gets the focus */}
      <div className="absolute bottom-full right-0 z-20 hidden group-focus-within/text:flex bg-card border border-border rounded-lg shadow-sm">
        {TOOLS.map(({ name, key, icon, change }) => (
          <button
            key={name}
            type="button"
            aria-label={name}
            title={`${name} (Ctrl+${key.toUpperCase()})`}
            // Keeps the focus and the selection of the text
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              const textarea = box.current?.querySelector("textarea");
              if (textarea) apply(textarea, change);
            }}
            className="w-8 h-8 pointer-coarse:w-11 pointer-coarse:h-11 text-sm text-text hover:bg-well rounded-lg"
          >
            {icon}
          </button>
        ))}
      </div>
    </div>
  );
}

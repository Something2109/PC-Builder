"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { useT } from "@/i18n/client";

import { mergeClass } from "../mergeClass";

interface ModalWrapperProps {
  children: React.ReactNode;
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  className?: string;
}

export default function ModalWrapper({
  children,
  isOpen,
  onClose,
  title,
  className,
}: Readonly<ModalWrapperProps>) {
  const t = useT("ui");
  const [mountNode, setMountNode] = useState<HTMLElement | null>(null);
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = document.getElementById("modal-root") ?? document.body;
    queueMicrotask(() => setMountNode(el));
  }, []);

  // Escape key to close
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Lock body scroll when open
  useEffect(() => {
    if (!isOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen]);

  // Click outside to close
  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (modalRef.current && !modalRef.current.contains(e.target as Node)) {
      onClose();
    }
  };

  if (!isOpen || !mountNode) return null;

  return createPortal(
    <div
      onClick={handleBackdropClick}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200"
    >
      <div
        ref={modalRef}
        data-overlay-root="true"
        className={mergeClass(
          "surface w-full max-w-4xl max-h-[90vh] overflow-y-auto p-6 relative flex flex-col space-y-4 animate-in zoom-in-95",
          className
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border pb-3">
          <h3 className="text-xl font-bold text-text">{title ?? t("hardwareDetails")}</h3>
          <button
            type="button"
            onClick={onClose}
            className="size-8 rounded-lg flex items-center justify-center bg-card/5 border border-border hover:bg-card/10 hover:border-accent/40 transition text-muted hover:text-text font-bold"
            aria-label={t("closeModal")}
          >
            ×
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 min-h-0 overflow-y-auto">{children}</div>
      </div>
    </div>,
    mountNode
  );
}

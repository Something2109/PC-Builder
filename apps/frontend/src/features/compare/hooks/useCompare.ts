"use client";

import Part, { Products } from "@pc-builder/shared/part";
import { useMemo, useSyncExternalStore } from "react";

import { MAX_COMPARED } from "../utils/address";

const STORAGE_KEY = "pc-builder:compare";
const CHANGED = "pc-builder:compare-changed";

export type ComparedPart = Pick<Part.BasicInfo, "id" | "name" | "slug">;

/** The chosen parts of each kind: a CPU is never compared with a case. */
type Selection = Partial<Record<Products, ComparedPart[]>>;

/** Used when the browser refuses to store: the choice then lasts as long as the page. */
let unsaved: string | undefined;

function read() {
  if (unsaved !== undefined) return unsaved;
  try {
    return localStorage.getItem(STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

function write(text: string) {
  try {
    localStorage.setItem(STORAGE_KEY, text);
    unsaved = undefined;
  } catch {
    unsaved = text;
  }
  window.dispatchEvent(new Event(CHANGED));
}

/** `storage` tells about the other tabs only. */
function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGED, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGED, onChange);
  };
}

const isComparedPart = (value: unknown): value is ComparedPart => {
  const part = value as ComparedPart | null;
  return [part?.id, part?.name, part?.slug].every((text) => typeof text === "string");
};

/** Anything unreadable is left out. */
function parse(text: string): Selection {
  try {
    const saved = JSON.parse(text || "{}") ?? {};
    return Object.fromEntries(
      Object.values(Products).map((product) => {
        const parts = Array.isArray(saved[product]) ? saved[product] : [];
        return [product, parts.filter(isComparedPart).slice(0, MAX_COMPARED)];
      })
    );
  } catch {
    return {};
  }
}

/** The parts of a kind chosen to be compared, kept in the browser. */
export function useCompare(product: Products) {
  // The server cannot read it: nothing is chosen in the first render.
  const text = useSyncExternalStore(subscribe, read, () => "");
  const parts = useMemo(() => parse(text)[product] ?? [], [text, product]);

  /** Replace every chosen part of this kind. */
  const choose = (chosen: ComparedPart[]) => {
    const kept = chosen.slice(0, MAX_COMPARED).map(({ id, name, slug }) => ({ id, name, slug }));
    write(JSON.stringify({ ...parse(read()), [product]: kept }));
  };

  const has = (id: string) => parts.some((part) => part.id === id);
  const remove = (id: string) => choose(parts.filter((part) => part.id !== id));
  const toggle = (part: ComparedPart) =>
    has(part.id) ? remove(part.id) : choose([...parts, part]);

  return { parts, full: parts.length >= MAX_COMPARED, has, toggle, remove, choose } as const;
}

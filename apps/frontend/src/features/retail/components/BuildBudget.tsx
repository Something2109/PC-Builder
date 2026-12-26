"use client";

import { useSyncExternalStore } from "react";

import { useT } from "@/i18n/client";
import { Input } from "@/ui/Input";

import { formatPrice } from "../utils/price";

const STORAGE_KEY = "pc-builder:budget";
const CHANGED = "pc-builder:budget-changed";

/** Used when the browser refuses to store: the budget then lasts as long as the page. */
let unsaved = "";

function read() {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? "";
  } catch {
    return unsaved;
  }
}

function write(text: string) {
  try {
    localStorage.setItem(STORAGE_KEY, text);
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

/** The most to spend on a build, kept in the browser. @param total Undefined when unknown. */
export default function BuildBudget({ total }: { total?: number }) {
  // The server cannot read it: the field is empty in the first render.
  const text = useSyncExternalStore(subscribe, read, () => "");
  const t = useT("retail");

  const budget = Number(text);
  const left = budget > 0 && total !== undefined ? budget - total : undefined;

  return (
    <div className="mt-3 pt-3 border-t border-border">
      <label className="block text-sm text-text/65">
        {t("budget")}
        <Input
          type="number"
          min={0}
          step="any"
          value={text}
          onChange={(event) => write(event.target.value)}
          placeholder={t("budgetPlaceholder")}
          className="block w-full mt-1 px-3 py-2 rounded-lg bg-card border border-border text-sm text-text focus:outline-none focus:border-accent"
        />
      </label>
      {left !== undefined && (
        <p className={`mt-1.5 text-sm font-semibold ${left < 0 ? "text-danger" : "text-text"}`}>
          {left < 0
            ? t("overBudget", { price: formatPrice(-left) })
            : t("budgetLeft", { price: formatPrice(left) })}
        </p>
      )}
    </div>
  );
}

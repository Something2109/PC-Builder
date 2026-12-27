interface RestoreBarProps {
  savedAt: Date;
  /** Whether the article was saved again after these changes were made. */
  isOutdated: boolean;
  onRestore: () => void;
  onDiscard: () => void;
}

/** Offers the changes which were written before, but never saved. */
export function RestoreBar({ savedAt, isOutdated, onRestore, onDiscard }: RestoreBarProps) {
  return (
    <div
      role="status"
      className="sticky top-18 lg:top-2 z-30 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-lg"
    >
      <div className="text-sm">
        <p className="font-semibold text-text">
          This browser has unsaved changes of {savedAt.toLocaleString("en-GB")}.
        </p>
        <p className="text-muted">
          {isOutdated
            ? "The article was saved again since. If you restore and save them, they replace that version."
            : "Choose first: until then, what you write now is not kept."}
        </p>
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={onDiscard}
          className="py-1.5 px-3 pointer-coarse:min-h-11 bg-well hover:bg-border text-sm font-semibold rounded-xl transition-colors"
        >
          Discard
        </button>
        <button
          type="button"
          onClick={onRestore}
          className="py-1.5 px-3 pointer-coarse:min-h-11 bg-accent hover:bg-accent-hover text-on-accent text-sm font-bold rounded-xl transition-colors"
        >
          Restore
        </button>
      </div>
    </div>
  );
}

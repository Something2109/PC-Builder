import { useCallback, useEffect, useRef } from "react";

const INTERVAL = 2000;

interface AutosaveOptions {
  /** While it is false, nothing is kept or forgotten. */
  enabled: boolean;
  /** The text of what is written now. */
  snapshot: () => string;
  /** The text of what is saved already. */
  saved: string;
  keep: () => void;
  forget: () => void;
}

/**
 * Keep what is written every few seconds, and when the page is hidden or left.
 * @returns A function to call when there is nothing to keep anymore, as after saving.
 */
export function useAutosave(options: AutosaveOptions) {
  const latest = useRef(options);
  useEffect(() => {
    latest.current = options;
  });

  const kept = useRef(options.saved);
  const finished = useRef(false);

  useEffect(() => {
    const check = () => {
      const { enabled, snapshot, saved, keep, forget } = latest.current;
      if (!enabled || finished.current) return;

      const text = snapshot();
      if (text === kept.current) return;
      if (text === saved) forget();
      else keep();
      kept.current = text;
    };

    const timer = setInterval(check, INTERVAL);
    // A phone can close a hidden page without telling it.
    document.addEventListener("visibilitychange", check);
    window.addEventListener("pagehide", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("pagehide", check);
      check();
    };
  }, []);

  return useCallback(() => {
    finished.current = true;
    latest.current.forget();
  }, []);
}

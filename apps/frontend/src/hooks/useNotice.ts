import { useCallback, useEffect, useState } from "react";

export type Notice = { type: "success" | "error"; message: string };

const DURATION = { success: 3000, error: 5000 };

/** A message about the last action, which disappears by itself. */
export function useNotice() {
  const [notice, setNotice] = useState<Notice | null>(null);

  useEffect(() => {
    if (!notice) return;

    const timer = setTimeout(() => setNotice(null), DURATION[notice.type]);
    return () => clearTimeout(timer);
  }, [notice]);

  const notify = useCallback(
    (type: Notice["type"], message: string) => setNotice({ type, message }),
    []
  );

  return { notice, notify };
}

import { ReactNode } from "react";

export function Badge({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <span className="inline-block w-fit rounded-lg bg-accent/10 px-2.5 py-1 text-xs font-semibold text-accent-link">
      {children}
    </span>
  );
}

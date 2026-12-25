import { ReactNode } from "react";

import { Surface } from "@/ui/Surface";

/** A page with a panel beside its content. On phones, the panel folds above the content. */
export function SidebarLayout({
  title,
  sidebar,
  children,
}: Readonly<{ title: string; sidebar: ReactNode; children: ReactNode }>) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
      <aside className="lg:col-span-1">
        <details className="surface lg:hidden p-6 group">
          <summary className="flex items-center justify-between cursor-pointer list-none select-none">
            <h2 className="text-lg font-bold text-text">{title}</h2>
            <span
              aria-hidden
              className="text-muted transition-transform duration-200 group-open:rotate-180"
            >
              ▼
            </span>
          </summary>
          <div className="mt-4">{sidebar}</div>
        </details>

        <Surface className="hidden lg:block space-y-4">
          <h2 className="text-lg font-bold text-text">{title}</h2>
          {sidebar}
        </Surface>
      </aside>

      <div className="lg:col-span-3 min-w-0 space-y-6">{children}</div>
    </div>
  );
}

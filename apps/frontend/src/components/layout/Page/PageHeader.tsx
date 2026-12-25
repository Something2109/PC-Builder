import Link from "next/link";
import { ReactNode } from "react";

/**
 * The title of a page.
 * @param back The page above this one.
 * @param actions The buttons beside the title.
 */
export function PageHeader({
  title,
  description,
  back,
  actions,
}: Readonly<{
  title: ReactNode;
  description?: ReactNode;
  back?: { href: string; label: string };
  actions?: ReactNode;
}>) {
  return (
    <header className="space-y-2">
      {back && (
        <Link href={back.href} className="text-sm font-bold text-accent-link hover:underline">
          &larr; {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-text">{title}</h1>
          {description && <p className="mt-1 text-text/70">{description}</p>}
        </div>
        {actions}
      </div>
    </header>
  );
}

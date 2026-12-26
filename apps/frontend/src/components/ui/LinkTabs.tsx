import Link from "next/link";

/** Choices of a list which are kept in the address. */
export function LinkTabs({
  label,
  tabs,
}: Readonly<{
  label: string;
  tabs: { href: string; text: string; count: number; current: boolean }[];
}>) {
  return (
    <nav aria-label={label} className="flex flex-wrap gap-2">
      {tabs.map(({ href, text, count, current }) => (
        <Link
          key={href}
          href={href}
          aria-current={current ? "page" : undefined}
          className={`flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors ${
            current ? "bg-accent/10 text-accent-link" : "bg-card shadow-soft hover:text-accent-link"
          }`}
        >
          {text} <span className="font-normal opacity-80">{count}</span>
        </Link>
      ))}
    </nav>
  );
}

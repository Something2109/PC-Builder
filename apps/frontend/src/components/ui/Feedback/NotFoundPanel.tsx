import { SearchBar } from "@/layout/SearchBar";

import { PrimaryLink, RedirectButton } from "../Button";
import { Surface } from "../Surface";

/** Shown at an address with nothing behind it: say so and offer ways on. */
export function NotFoundPanel({
  title = "Page not found",
  description = "The address may be mistyped, or the page may have moved.",
}: Readonly<{ title?: string; description?: string }>) {
  return (
    <Surface className="mx-auto mt-8 w-full max-w-2xl space-y-6 py-12 text-center md:px-12">
      <div>
        <p className="text-sm font-bold text-accent-link">404</p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight">{title}</h1>
        <p className="mt-2 text-muted">{description}</p>
      </div>
      <div className="text-left">
        <SearchBar />
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <PrimaryLink href="/part">Browse all parts</PrimaryLink>
        <RedirectButton href="/">Go to the home page</RedirectButton>
      </div>
    </Surface>
  );
}

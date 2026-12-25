import type { Metadata } from "next";

import { NotFoundPanel } from "@/ui/Feedback/NotFoundPanel";

export const metadata: Metadata = { title: "Part not found" };

export default function NotFound() {
  return (
    <NotFoundPanel
      title="Part not found"
      description="No part has this address. Search for its name, or pick a category above."
    />
  );
}

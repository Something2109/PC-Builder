import type { Metadata } from "next";

import { NotFoundPanel } from "@/ui/Feedback/NotFoundPanel";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return <NotFoundPanel />;
}

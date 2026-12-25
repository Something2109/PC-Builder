import type { Metadata } from "next";

import { Roles } from "@pc-builder/shared/user";

import { AuthRole } from "@/features/auth";
import { CrawlerControl } from "@/features/crawler";

export const metadata: Metadata = {
  title: "Crawler",
};

export default function CrawlerPage() {
  return (
    <AuthRole roles={[Roles.ADMIN]}>
      <CrawlerControl />
    </AuthRole>
  );
}

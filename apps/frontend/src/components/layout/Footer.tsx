import Link from "next/link";

import { getT } from "@/i18n/server";

export default async function Footer({ topics }: Readonly<{ topics: string[] }>) {
  const t = await getT("layout");

  return (
    <footer className="w-full mt-auto bg-card shadow-soft py-12 px-6">
      <div className="container mx-auto grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="flex flex-col gap-3">
          <Link className="font-bold text-lg md:text-xl text-accent-link" href={"/"}>
            PC BUILDER
          </Link>
          <p className="text-sm text-text/70 leading-relaxed">{t("footerText")}</p>
        </div>
        <div>
          <h4 className="font-semibold text-sm text-accent-link mb-3">{t("platform")}</h4>
          <div className="flex flex-col gap-2">
            {topics.includes("introduction") && (
              <Link
                href="/introduction"
                className="text-sm text-text/70 hover:text-accent-link transition-colors"
              >
                {t("introduction")}
              </Link>
            )}
            {topics.includes("guide") && (
              <Link
                href="/guide"
                className="text-sm text-text/70 hover:text-accent-link transition-colors"
              >
                {t("builderGuide")}
              </Link>
            )}
            <Link
              href="/part"
              className="text-sm text-text/70 hover:text-accent-link transition-colors"
            >
              {t("partsDirectory")}
            </Link>
            <Link
              href="/brand"
              className="text-sm text-text/70 hover:text-accent-link transition-colors"
            >
              {t("brands")}
            </Link>
            <Link
              href="/shop"
              className="text-sm text-text/70 hover:text-accent-link transition-colors"
            >
              {t("shops")}
            </Link>
            <Link
              href="/build"
              className="text-sm text-text/70 hover:text-accent-link transition-colors"
            >
              {t("systemBuilder")}
            </Link>
          </div>
        </div>
        <div>
          <h4 className="font-semibold text-sm text-accent-link mb-3">{t("categories")}</h4>
          <div className="grid grid-cols-2 gap-2">
            <Link
              href="/part/cpu"
              className="text-sm text-text/70 hover:text-accent-link transition-colors"
            >
              CPU
            </Link>
            <Link
              href="/part/graphic_card"
              className="text-sm text-text/70 hover:text-accent-link transition-colors"
            >
              {t("gpu")}
            </Link>
            <Link
              href="/part/mainboard"
              className="text-sm text-text/70 hover:text-accent-link transition-colors"
            >
              {t("motherboard")}
            </Link>
            <Link
              href="/part/ram"
              className="text-sm text-text/70 hover:text-accent-link transition-colors"
            >
              RAM
            </Link>
            <Link
              href="/part/ssd"
              className="text-sm text-text/70 hover:text-accent-link transition-colors"
            >
              SSD
            </Link>
            <Link
              href="/part/case"
              className="text-sm text-text/70 hover:text-accent-link transition-colors"
            >
              {t("case")}
            </Link>
          </div>
        </div>
        <div>
          <h4 className="font-semibold text-sm text-accent-link mb-3">{t("system")}</h4>
          <p className="text-sm text-text/70 mb-4 leading-relaxed">{t("systemText")}</p>
          <span className="text-sm text-text/65 block">
            © {new Date().getFullYear()} PC Builder.
          </span>
        </div>
      </div>
    </footer>
  );
}

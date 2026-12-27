import type { Metadata } from "next";

import { Inter, Lora, Outfit, Plus_Jakarta_Sans } from "next/font/google";

import { AuthWrapper } from "@/features/auth";
import { verifyToken } from "@/features/auth/server";
import { BuildProvider } from "@/features/build/hooks/BuildContext";
import { I18nProvider } from "@/i18n/client";
import { clientMessagesOf } from "@/i18n/messages";
import { getLocale, getT } from "@/i18n/server";
import { ThemeBody } from "@/layout/Body";
import Footer from "@/layout/Footer";
import QueryProvider from "@/layout/QueryProvider";
import Sidebar from "@/layout/Sidebar";
import { sidebarScript } from "@/layout/sidebarState";
import { themeScript } from "@/layout/theme";
import { getTopicsWithArticles } from "@/utils/catalog";
import { getSiteUrl } from "@/utils/site";

import "../../public/stylesheets/globals.css";

const inter = Inter({
  subsets: ["latin", "vietnamese"],
  variable: "--font-inter",
  display: "swap",
});

// The titles: one font for each language, as Outfit has no Vietnamese letters.
// They are not preloaded, since every page would then load both. See globals.css.
const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
  preload: false,
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin", "vietnamese"],
  variable: "--font-jakarta",
  display: "swap",
  preload: false,
});

// The text of the articles. The serif fonts of the systems can lack the Vietnamese letters.
const lora = Lora({
  subsets: ["latin", "vietnamese"],
  style: ["normal", "italic"],
  variable: "--font-lora",
  display: "swap",
  preload: false,
});

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT("layout");

  return {
    metadataBase: new URL(await getSiteUrl()),
    title: { default: "PC Builder", template: "%s | PC Builder" },
    description: t("siteText"),
    openGraph: { siteName: "PC Builder", type: "website" },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [user, topics, locale] = await Promise.all([
    verifyToken(),
    getTopicsWithArticles(),
    getLocale(),
  ]);

  return (
    // The scripts add the theme and the state of the sidebar before React hydrates.
    <html
      lang={locale}
      className={`${inter.variable} ${outfit.variable} ${jakarta.variable} ${lora.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript + sidebarScript }} />
      </head>
      <I18nProvider locale={locale} messages={clientMessagesOf(locale)}>
        <QueryProvider>
          <AuthWrapper user={user}>
            <ThemeBody>
              <Sidebar topics={topics} />
              <BuildProvider>
                <main className="container w-11/12 min-h-screen mx-auto *:my-4">{children}</main>
              </BuildProvider>
              <Footer topics={topics} />
            </ThemeBody>
          </AuthWrapper>
        </QueryProvider>
      </I18nProvider>
    </html>
  );
}

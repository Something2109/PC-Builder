import { Inter, Outfit } from "next/font/google";

import { AuthWrapper } from "@/features/auth";
import { verifyToken } from "@/features/auth/server";
import { BuildProvider } from "@/features/build/hooks/BuildContext";
import { ThemeBody } from "@/layout/Body";
import Footer from "@/layout/Footer";
import Header from "@/layout/Header";
import QueryProvider from "@/layout/QueryProvider";
import { themeScript } from "@/layout/theme";
import { getTopicsWithArticles } from "@/utils/catalog";

import "../../public/stylesheets/globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
});

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [user, topics] = await Promise.all([verifyToken(), getTopicsWithArticles()]);

  return (
    // The theme script adds the class before React hydrates.
    <html lang="en" className={`${inter.variable} ${outfit.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <QueryProvider>
        <AuthWrapper user={user}>
          <ThemeBody>
            <Header topics={topics} />
            <BuildProvider>
              <main className="container w-11/12 min-h-screen mx-auto *:my-4">{children}</main>
            </BuildProvider>
            <Footer topics={topics} />
          </ThemeBody>
        </AuthWrapper>
      </QueryProvider>
    </html>
  );
}

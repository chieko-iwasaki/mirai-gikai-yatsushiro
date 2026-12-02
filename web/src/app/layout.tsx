import "./globals.css";
import { buildThemeCss } from "@mirai-gikai/shared/homepage/brand-palette";
import type { Metadata, Viewport } from "next";
import { Lexend_Giga, Noto_Sans_JP } from "next/font/google";
import NextTopLoader from "nextjs-toploader";
import type { ReactNode } from "react";
import { siteConfig } from "@/config/site.config";
import { NewPostProvider } from "@/features/new-posts/client/components/new-post-provider";
import { SiteAppearanceProvider } from "@/features/site-appearance/client/components/site-appearance-provider";
import { getSiteAppearance } from "@/features/site-appearance/server/loaders/get-site-appearance";
import { env } from "@/lib/env";

const notoSansJP = Noto_Sans_JP({
  variable: "--font-noto-sans-jp",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

const lexendGiga = Lexend_Giga({
  variable: "--font-lexend-giga",
  subsets: ["latin"],
  weight: ["400", "500", "700", "800", "900"],
});

const ogImage = {
  url: siteConfig.assets.ogpImage,
  width: 1200,
  height: 630,
};

export async function generateMetadata(): Promise<Metadata> {
  const { siteTitle } = await getSiteAppearance();
  const image = { ...ogImage, alt: `${siteTitle}のOGPイメージ` };
  return {
    metadataBase: new URL(env.webUrl),
    // 各ページは短いタイトルだけを指定し、「 | サイト名」はここで付ける
    title: { default: siteTitle, template: `%s | ${siteTitle}` },
    description: siteConfig.siteDescription,
    keywords: [...siteConfig.keywords],
    icons: {
      icon: siteConfig.assets.icon,
      apple: siteConfig.assets.icon,
    },
    manifest: "/manifest.webmanifest",
    openGraph: {
      title: siteTitle,
      description: siteConfig.siteDescription,
      images: [image],
      siteName: siteTitle,
    },
    twitter: {
      card: "summary_large_image",
      title: siteTitle,
      description: siteConfig.siteDescription,
      images: [image.url],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
  };
}

export async function generateViewport(): Promise<Viewport> {
  const { brandColor } = await getSiteAppearance();
  return {
    width: "device-width",
    initialScale: 1,
    maximumScale: 1,
    themeColor: brandColor,
    // モバイルでキーボード表示時にチャット入力欄が隠れないようにする
    interactiveWidget: "resizes-content",
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const appearance = await getSiteAppearance();
  const themeCss = buildThemeCss(appearance.brandColor);
  return (
    <html lang="ja">
      <head>
        {themeCss && (
          // biome-ignore lint/security/noDangerouslySetInnerHtml: 色は #RRGGBB 形式で検証済みの値から生成している
          <style dangerouslySetInnerHTML={{ __html: themeCss }} />
        )}
      </head>
      <body
        className={`${notoSansJP.variable} ${lexendGiga.variable} font-sans antialiased bg-mirai-surface-light`}
      >
        <NextTopLoader showSpinner={false} color={appearance.brandColor} />
        <SiteAppearanceProvider value={appearance}>
          <NewPostProvider>{children}</NewPostProvider>
        </SiteAppearanceProvider>
      </body>
    </html>
  );
}

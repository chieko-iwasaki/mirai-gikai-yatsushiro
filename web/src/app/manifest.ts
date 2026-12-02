import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site.config";
import { getSiteAppearance } from "@/features/site-appearance/server/loaders/get-site-appearance";

const ICON_TYPES: Record<string, string> = {
  svg: "image/svg+xml",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
};

/** URLの拡張子からアイコンの種類を判定する（不明な場合は種類を指定しない） */
function iconType(url: string): string | undefined {
  const extension = url.split(/[?#]/)[0].split(".").pop()?.toLowerCase();
  return extension ? ICON_TYPES[extension] : undefined;
}

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const { siteTitle, brandColor, iconUrl } = await getSiteAppearance();
  return {
    name: siteTitle,
    short_name: siteTitle,
    description: siteConfig.siteDescription,
    start_url: "/",
    display: "standalone",
    background_color: siteConfig.backgroundColor,
    theme_color: brandColor,
    orientation: "portrait-primary",
    icons: [
      {
        src: iconUrl,
        sizes: "any",
        type: iconType(iconUrl),
        purpose: "any",
      },
    ],
  };
}

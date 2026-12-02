import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site.config";
import { getSiteAppearance } from "@/features/site-appearance/server/loaders/get-site-appearance";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const { siteTitle, brandColor } = await getSiteAppearance();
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
        src: siteConfig.assets.icon,
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}

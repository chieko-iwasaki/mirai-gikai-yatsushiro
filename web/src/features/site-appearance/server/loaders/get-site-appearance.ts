import "server-only";
import {
  DEFAULT_SITE_SYMBOL,
  homepageDefaults,
} from "@mirai-gikai/shared/homepage/content";
import { getHomepageContent } from "@/features/homepage/server/repositories/homepage-repository";
import type { SiteAppearance } from "../../shared/types";

/**
 * 管理画面の「サイト全体の見た目」（表示名・シンボル・色）を取得する。
 * 取得に失敗してもサイト全体が止まらないよう、既定値にフォールバックする。
 */
export async function getSiteAppearance(): Promise<SiteAppearance> {
  try {
    const content = await getHomepageContent();
    return {
      siteTitle: content.siteTitle,
      symbolUrl: content.siteSymbol,
      brandColor: content.brandColor,
    };
  } catch (error) {
    console.error("サイトの見た目を取得できませんでした", error);
    return {
      siteTitle: homepageDefaults.siteTitle,
      symbolUrl: DEFAULT_SITE_SYMBOL,
      brandColor: homepageDefaults.brandColor,
    };
  }
}

import "server-only";
import { homepageDefaults } from "@mirai-gikai/shared/homepage/content";
import { getHomepageContent } from "@/features/homepage/server/repositories/homepage-repository";
import { toSiteAppearance } from "../../shared/to-site-appearance";
import type { SiteAppearance } from "../../shared/types";

/**
 * 管理画面の「サイト全体の見た目」「サイト運営・外部リンク」を取得する。
 * 取得に失敗してもサイト全体が止まらないよう、既定値にフォールバックする。
 */
export async function getSiteAppearance(): Promise<SiteAppearance> {
  try {
    return toSiteAppearance(await getHomepageContent());
  } catch (error) {
    console.error("サイトの見た目を取得できませんでした", error);
    return toSiteAppearance(homepageDefaults);
  }
}

import "server-only";
import { siteConfig } from "@mirai-gikai/shared/config/site-config";
import { buildSiteTitle } from "@mirai-gikai/shared/homepage/site-name";
import { getHomepageForAdmin } from "../repositories/homepage-repository";

/**
 * 管理画面の表示に使うサイト名。公開サイトと同じく、管理画面で設定したサイト名に追従する。
 * 取得に失敗しても画面が止まらないよう、環境変数・既定値にフォールバックする。
 */
export async function getAdminSiteName(): Promise<{
  siteTitle: string;
  brandName: string;
}> {
  try {
    const { content } = await getHomepageForAdmin();
    return {
      siteTitle: buildSiteTitle(content.siteBrandName, siteConfig.cityName),
      brandName: content.siteBrandName,
    };
  } catch (error) {
    console.error("サイト名を取得できませんでした", error);
    return { siteTitle: siteConfig.siteName, brandName: siteConfig.brandName };
  }
}

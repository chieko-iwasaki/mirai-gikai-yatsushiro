import type { HomepageContent } from "@mirai-gikai/shared/homepage/content";
import type { SiteAppearance } from "./types";

/** トップページの編集内容から、サイト全体で使う設定を取り出す */
export function toSiteAppearance(content: HomepageContent): SiteAppearance {
  return {
    siteTitle: content.siteTitle,
    symbolUrl: content.siteSymbol,
    brandColor: content.brandColor,
    iconUrl: content.siteIcon,
    ogpImageUrl: content.ogpImage,
    operatorName: content.operatorName,
    operatorContactUrl: content.operatorContactUrl,
    councilBaseUrl: content.councilBaseUrl,
    councilBillsUrl: content.councilBillsUrl,
  };
}

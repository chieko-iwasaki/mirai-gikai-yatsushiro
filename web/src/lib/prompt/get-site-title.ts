import "server-only";
import { getSiteAppearance } from "@/features/site-appearance/server/loaders/get-site-appearance";

/** 管理画面で設定したサイト名（サイト名＠自治体名）。AIの文言に使う */
export async function getSiteTitle(): Promise<string> {
  return (await getSiteAppearance()).siteTitle;
}

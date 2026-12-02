import "server-only";
import { buildHashtag } from "@mirai-gikai/shared/homepage/site-name";
import { getDifficultyLevel } from "@/features/bill-difficulty/server/loaders/get-difficulty-level";
import { getSiteAppearance } from "@/features/site-appearance/server/loaders/get-site-appearance";
import { getOrigin } from "@/lib/utils/url";
import {
  createBillShareUrl,
  createShareMessage,
} from "../../client/utils/share";
import type { BillWithContent } from "../../shared/types";

/**
 * 議案のシェアに必要なすべてのデータを取得
 * ハッシュタグは管理画面で設定したサイト名に追従する
 */
export async function getBillShareData(bill: BillWithContent) {
  const [origin, difficulty, { brandName }] = await Promise.all([
    getOrigin(),
    getDifficultyLevel(),
    getSiteAppearance(),
  ]);

  return {
    shareUrl: createBillShareUrl(origin, bill.id, difficulty),
    shareMessage: createShareMessage(bill, buildHashtag(brandName)),
    // シェア用OGP画像を優先的に使用、なければ通常のサムネイル
    thumbnailUrl: bill.share_thumbnail_url || bill.thumbnail_url,
  };
}

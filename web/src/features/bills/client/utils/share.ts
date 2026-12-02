import { siteConfig } from "@/config/site.config";
import type { DifficultyLevelEnum } from "@/features/bill-difficulty/shared/types";
import type { BillWithContent } from "../../shared/types";

/**
 * シェアURLを生成
 */
export function createBillShareUrl(
  origin: string,
  billId: string,
  difficulty: DifficultyLevelEnum
): string {
  return `${origin}/bills/${billId}?difficulty=${difficulty}`;
}

/**
 * シェアメッセージを生成
 */
export function createShareMessage(
  bill: BillWithContent,
  hashtag: string = siteConfig.twitterHashtag
): string {
  const displayTitle = bill.bill_content?.title ?? bill.name;
  return `${displayTitle} #${hashtag}`;
}

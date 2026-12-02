import "server-only";
import { findLatestSessionSlugWithPublishedBills } from "../repositories/bill-repository";

/** トップの「議案」バナーのリンク先に使う、議案がある最新の会期のスラッグ */
export async function getLatestSessionWithBills(): Promise<string | null> {
  return findLatestSessionSlugWithPublishedBills();
}

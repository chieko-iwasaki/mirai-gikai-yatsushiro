import "server-only";
import { createAdminClient } from "@mirai-gikai/supabase";
import { BILL_VOTE_SNAPSHOTS } from "../../shared/data/bill-vote-snapshots";
import type { BillVoteSnapshot } from "../../shared/types/bill-vote";
import { parseBillVoteRow } from "../../shared/utils/parse-bill-vote-row";

export async function getBillVoteSnapshot(
  billId: string
): Promise<BillVoteSnapshot | null> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("bill_votes")
    .select("*")
    .eq("bill_id", billId)
    .maybeSingle();

  if (!error && data) {
    const parsed = parseBillVoteRow(data);
    if (parsed) {
      return parsed;
    }
  }

  return (
    BILL_VOTE_SNAPSHOTS.find((snapshot) => snapshot.billId === billId) ?? null
  );
}

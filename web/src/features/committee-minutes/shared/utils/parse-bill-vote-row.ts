import type { Database } from "@mirai-gikai/supabase";
import type {
  BillVoteResult,
  BillVoteSnapshot,
  MemberVote,
} from "../types/bill-vote";

type BillVoteRow = Database["public"]["Tables"]["bill_votes"]["Row"];

const VALID_VOTE_RESULTS: ReadonlySet<string> = new Set<BillVoteResult>([
  "for",
  "against",
  "absent",
  "withdrawn",
  "excluded",
  "chair",
]);

function isMemberVote(value: unknown): value is MemberVote {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  return (
    (candidate.politicianId === null ||
      typeof candidate.politicianId === "string") &&
    typeof candidate.name === "string" &&
    candidate.name.length > 0 &&
    (candidate.faction === null || typeof candidate.faction === "string") &&
    typeof candidate.result === "string" &&
    VALID_VOTE_RESULTS.has(candidate.result)
  );
}

/**
 * DBの bill_votes レコードを BillVoteSnapshot に変換する純粋関数。
 * 投票配列が空または不正な場合は null を返す。
 */
export function parseBillVoteRow(row: BillVoteRow): BillVoteSnapshot | null {
  if (!Array.isArray(row.votes)) return null;
  const votes: MemberVote[] = [];
  for (const item of row.votes) {
    if (!isMemberVote(item)) return null;
    votes.push({
      politicianId: item.politicianId,
      name: item.name,
      faction: item.faction,
      result: item.result,
    });
  }
  if (votes.length === 0) return null;

  return {
    billId: row.bill_id,
    billNumber: row.bill_number,
    targetTitle: row.target_title,
    meeting: row.meeting,
    decisionDate: row.decision_date,
    sourceUrl: row.source_url,
    sourcePage: row.source_page,
    ...(row.scope_note ? { scopeNote: row.scope_note } : {}),
    votes,
  };
}

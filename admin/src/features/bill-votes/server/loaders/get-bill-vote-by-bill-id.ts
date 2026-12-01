import "server-only";
import { createAdminClient } from "@mirai-gikai/supabase";
import {
  type BillVoteMember,
  type BillVoteRecord,
  type BillVoteResult,
  type RosterPolitician,
  VOTE_RESULT_OPTIONS,
} from "../../shared/types";

const VALID_RESULTS: ReadonlySet<string> = new Set<BillVoteResult>(
  VOTE_RESULT_OPTIONS
);

function parseVotesJson(raw: unknown): BillVoteMember[] {
  if (!Array.isArray(raw)) return [];
  const result: BillVoteMember[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const candidate = item as Record<string, unknown>;
    if (
      typeof candidate.name !== "string" ||
      typeof candidate.result !== "string" ||
      !VALID_RESULTS.has(candidate.result)
    ) {
      continue;
    }
    result.push({
      politicianId:
        typeof candidate.politicianId === "string"
          ? candidate.politicianId
          : null,
      name: candidate.name,
      faction: typeof candidate.faction === "string" ? candidate.faction : null,
      result: candidate.result as BillVoteResult,
    });
  }
  return result;
}

export async function getBillVoteByBillId(
  billId: string
): Promise<BillVoteRecord | null> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("bill_votes")
    .select("*")
    .eq("bill_id", billId)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return {
    billId: data.bill_id,
    billNumber: data.bill_number,
    targetTitle: data.target_title,
    meeting: data.meeting,
    decisionDate: data.decision_date,
    sourceUrl: data.source_url,
    sourcePage: data.source_page,
    scopeNote: data.scope_note,
    votes: parseVotesJson(data.votes),
  };
}

export async function getCurrentRosterPoliticians(): Promise<
  RosterPolitician[]
> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("politicians")
    .select("id, name, faction")
    .eq("is_current", true)
    .order("seat_number", { ascending: true, nullsFirst: false })
    .order("number", { ascending: true });

  if (error || !data) {
    return [];
  }

  return data.map((row) => ({
    id: row.id,
    name: row.name,
    faction: row.faction,
  }));
}

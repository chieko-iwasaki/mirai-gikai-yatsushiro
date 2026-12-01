import type {
  BillVoteMember,
  BillVoteResult,
  RosterPolitician,
} from "../types";

export const DEFAULT_CHAIR_NAME = "田島寛信";

function normalizeName(name: string): string {
  return name.normalize("NFKC").replace(/\s+/g, "");
}

/**
 * 既存データがない場合に、議員名簿から初期の賛否配列を生成する純粋関数。
 * 議長（デフォルト: 田島 寛信）は "chair"、その他は "for" で初期化する。
 */
export function buildInitialBillVotes(
  politicians: readonly RosterPolitician[],
  existingVotes?: readonly BillVoteMember[]
): BillVoteMember[] {
  if (existingVotes && existingVotes.length > 0) {
    return existingVotes.map((vote) => ({ ...vote }));
  }

  return politicians.map((politician) => ({
    politicianId: politician.id,
    name: politician.name,
    faction: politician.faction,
    result:
      normalizeName(politician.name) === DEFAULT_CHAIR_NAME ? "chair" : "for",
  }));
}

/**
 * 全議員の賛否を一括変更する純粋関数（既定では議長を保持する）。
 */
export function applyBulkVoteResult(
  votes: readonly BillVoteMember[],
  result: BillVoteResult,
  preserveChair = true
): BillVoteMember[] {
  return votes.map((vote) => {
    if (preserveChair && vote.result === "chair") {
      return { ...vote };
    }
    return { ...vote, result };
  });
}

export type VoteSummaryCounts = {
  forCount: number;
  againstCount: number;
  absentCount: number;
  withdrawnCount: number;
  excludedCount: number;
  chairCount: number;
};

/**
 * 賛否配列から種別ごとの人数を集計する純粋関数。
 */
export function summarizeVoteCounts(
  votes: readonly BillVoteMember[]
): VoteSummaryCounts {
  const counts: VoteSummaryCounts = {
    forCount: 0,
    againstCount: 0,
    absentCount: 0,
    withdrawnCount: 0,
    excludedCount: 0,
    chairCount: 0,
  };

  for (const vote of votes) {
    switch (vote.result) {
      case "for":
        counts.forCount += 1;
        break;
      case "against":
        counts.againstCount += 1;
        break;
      case "absent":
        counts.absentCount += 1;
        break;
      case "withdrawn":
        counts.withdrawnCount += 1;
        break;
      case "excluded":
        counts.excludedCount += 1;
        break;
      case "chair":
        counts.chairCount += 1;
        break;
    }
  }

  return counts;
}

export type FactionVoteGroup = {
  faction: string;
  members: Array<{ index: number; vote: BillVoteMember }>;
};

/**
 * 賛否配列を会派ごとにグループ化する純粋関数（出現順を維持）。
 */
export function groupVotesByFaction(
  votes: readonly BillVoteMember[]
): FactionVoteGroup[] {
  const groups = new Map<
    string,
    Array<{ index: number; vote: BillVoteMember }>
  >();

  votes.forEach((vote, index) => {
    const key = vote.faction?.trim() || "無所属";
    const list = groups.get(key) ?? [];
    list.push({ index, vote });
    groups.set(key, list);
  });

  return Array.from(groups.entries()).map(([faction, members]) => ({
    faction,
    members,
  }));
}

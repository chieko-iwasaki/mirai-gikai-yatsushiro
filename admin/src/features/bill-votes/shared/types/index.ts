export type BillVoteResult =
  | "for"
  | "against"
  | "absent"
  | "withdrawn"
  | "excluded"
  | "chair";

export type BillVoteMember = {
  politicianId: string | null;
  name: string;
  faction: string | null;
  result: BillVoteResult;
};

export type BillVoteRecord = {
  billId: string;
  billNumber: string;
  targetTitle: string;
  meeting: string;
  decisionDate: string;
  sourceUrl: string;
  sourcePage: number;
  scopeNote: string | null;
  votes: BillVoteMember[];
};

export type RosterPolitician = {
  id: string;
  name: string;
  faction: string | null;
};

export const VOTE_RESULT_LABELS: Record<BillVoteResult, string> = {
  for: "○ 賛成",
  against: "× 反対",
  absent: "欠 欠席",
  withdrawn: "退 退席",
  excluded: "除 除斥",
  chair: "議 議長",
};

export const VOTE_RESULT_OPTIONS: readonly BillVoteResult[] = [
  "for",
  "against",
  "absent",
  "withdrawn",
  "excluded",
  "chair",
];

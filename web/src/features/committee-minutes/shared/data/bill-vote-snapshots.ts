import type { BillVoteSnapshot } from "../types/bill-vote";

/**
 * 議案ごとの会派別採決結果のスナップショット（DBの bill_votes に無い場合のフォールバック）。
 * 自治体ごとに登録する。初期値は空。
 *
 * 登録例（expandBillVotes で会派・議員の名簿と記号列（○賛成/×反対/欠/退/除/議）から展開できる）:
 *   { billId, billNumber, targetTitle, meeting, sourceUrl, sourcePage,
 *     decisionDate, votes: expandBillVotes(ROSTER, MARKS) }
 */
export const BILL_VOTE_SNAPSHOTS: readonly BillVoteSnapshot[] = [];

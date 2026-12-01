import { describe, expect, it } from "vitest";
import {
  applyBulkVoteResult,
  buildInitialBillVotes,
  groupVotesByFaction,
  summarizeVoteCounts,
} from "./bill-vote-editor";

const samplePoliticians = [
  { id: "p1", name: "大津 將嘉", faction: "自由民主党" },
  { id: "p7", name: "田島 寛信", faction: "自由民主党" },
  { id: "p16", name: "斉藤 由美子", faction: "日本共産党" },
];

describe("buildInitialBillVotes", () => {
  it("既存データがない場合、議長のみchairで他はforとして初期化する", () => {
    const votes = buildInitialBillVotes(samplePoliticians);
    expect(votes).toEqual([
      {
        politicianId: "p1",
        name: "大津 將嘉",
        faction: "自由民主党",
        result: "for",
      },
      {
        politicianId: "p7",
        name: "田島 寛信",
        faction: "自由民主党",
        result: "chair",
      },
      {
        politicianId: "p16",
        name: "斉藤 由美子",
        faction: "日本共産党",
        result: "for",
      },
    ]);
  });

  it("既存データがある場合はそのコピーを返す", () => {
    const existing = [
      {
        politicianId: "p16",
        name: "斉藤 由美子",
        faction: "日本共産党",
        result: "against" as const,
      },
    ];
    const votes = buildInitialBillVotes(samplePoliticians, existing);
    expect(votes).toEqual(existing);
    expect(votes[0]).not.toBe(existing[0]);
  });
});

describe("applyBulkVoteResult", () => {
  it("preserveChairがtrueのとき議長を保持したまま他を一括変更する", () => {
    const initial = buildInitialBillVotes(samplePoliticians);
    const updated = applyBulkVoteResult(initial, "against", true);
    expect(updated.map((v) => v.result)).toEqual([
      "against",
      "chair",
      "against",
    ]);
  });

  it("preserveChairがfalseのとき全員を変更する", () => {
    const initial = buildInitialBillVotes(samplePoliticians);
    const updated = applyBulkVoteResult(initial, "for", false);
    expect(updated.map((v) => v.result)).toEqual(["for", "for", "for"]);
  });
});

describe("summarizeVoteCounts", () => {
  it("各賛否種別の件数を集計する", () => {
    const counts = summarizeVoteCounts([
      { politicianId: "1", name: "A", faction: "自民", result: "for" },
      { politicianId: "2", name: "B", faction: "共産", result: "against" },
      { politicianId: "3", name: "C", faction: "自民", result: "chair" },
      { politicianId: "4", name: "D", faction: null, result: "absent" },
    ]);
    expect(counts).toEqual({
      forCount: 1,
      againstCount: 1,
      absentCount: 1,
      withdrawnCount: 0,
      excludedCount: 0,
      chairCount: 1,
    });
  });
});

describe("groupVotesByFaction", () => {
  it("会派ごとに元のインデックス付きでグループ化する", () => {
    const initial = buildInitialBillVotes(samplePoliticians);
    const groups = groupVotesByFaction(initial);
    expect(groups).toHaveLength(2);
    expect(groups[0]?.faction).toBe("自由民主党");
    expect(groups[0]?.members.map((m) => m.index)).toEqual([0, 1]);
    expect(groups[1]?.faction).toBe("日本共産党");
    expect(groups[1]?.members.map((m) => m.index)).toEqual([2]);
  });
});

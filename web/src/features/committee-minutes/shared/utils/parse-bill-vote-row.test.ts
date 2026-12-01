import { describe, expect, it } from "vitest";
import { parseBillVoteRow } from "./parse-bill-vote-row";

const baseRow = {
  id: "vote-1",
  bill_id: "bill-1",
  bill_number: "議第94号",
  target_title: "工事請負契約の締結について（佐賀関復興市営住宅建設事業）",
  meeting: "令和8年第3回定例会（9月15日議決分）",
  decision_date: "2026-09-15",
  source_url:
    "https://www.city.oita.oita.jp/o186/shigikai/kaiginokekka/documents/giketukekka0928.pdf",
  source_page: 2,
  scope_note: null,
  created_at: "2026-12-01T00:00:00Z",
  updated_at: "2026-12-01T00:00:00Z",
  votes: [
    {
      politicianId: "p-1",
      name: "大津 將嘉",
      faction: "自由民主党",
      result: "for",
    },
    {
      politicianId: "p-7",
      name: "田島 寛信",
      faction: "自由民主党",
      result: "chair",
    },
  ],
};

describe("parseBillVoteRow", () => {
  it("有効なbill_votes行をBillVoteSnapshotに変換できる", () => {
    const result = parseBillVoteRow(baseRow);
    expect(result).toEqual({
      billId: "bill-1",
      billNumber: "議第94号",
      targetTitle: "工事請負契約の締結について（佐賀関復興市営住宅建設事業）",
      meeting: "令和8年第3回定例会（9月15日議決分）",
      decisionDate: "2026-09-15",
      sourceUrl:
        "https://www.city.oita.oita.jp/o186/shigikai/kaiginokekka/documents/giketukekka0928.pdf",
      sourcePage: 2,
      votes: [
        {
          politicianId: "p-1",
          name: "大津 將嘉",
          faction: "自由民主党",
          result: "for",
        },
        {
          politicianId: "p-7",
          name: "田島 寛信",
          faction: "自由民主党",
          result: "chair",
        },
      ],
    });
  });

  it("scope_noteが設定されている場合はscopeNoteに含める", () => {
    const result = parseBillVoteRow({
      ...baseRow,
      scope_note: "本ページは議第91号〜93号をまとめて扱っています",
    });
    expect(result?.scopeNote).toBe(
      "本ページは議第91号〜93号をまとめて扱っています"
    );
  });

  it("votesが空配列または不正な要素を含む場合はnullを返す", () => {
    expect(parseBillVoteRow({ ...baseRow, votes: [] })).toBeNull();
    expect(
      parseBillVoteRow({
        ...baseRow,
        votes: [
          {
            politicianId: "p-1",
            name: "テスト",
            faction: null,
            result: "invalid",
          },
        ],
      })
    ).toBeNull();
  });
});

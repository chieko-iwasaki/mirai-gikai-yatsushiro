import { describe, expect, it } from "vitest";
import { sortMeetingSessionsDesc } from "./sort-meeting-sessions";

describe("sortMeetingSessionsDesc", () => {
  it("開催日が新しい順（降順）に並べ替える", () => {
    const sessions = [
      { id: 1, date: "2026-03-02" },
      { id: 3, date: "2026-09-14" },
      { id: 2, date: "2026-06-15" },
    ];

    const sorted = sortMeetingSessionsDesc(sessions);

    expect(sorted.map((s) => s.id)).toEqual([3, 2, 1]);
    // 元の配列を変更しないこと
    expect(sessions.map((s) => s.id)).toEqual([1, 3, 2]);
  });

  it("同じ開催日の場合は id の降順にする", () => {
    const sessions = [
      { id: 10, date: "2026-09-10" },
      { id: 12, date: "2026-09-10" },
      { id: 11, date: "2026-09-10" },
    ];

    const sorted = sortMeetingSessionsDesc(sessions);

    expect(sorted.map((s) => s.id)).toEqual([12, 11, 10]);
  });

  it("開催日が未設定または空文字のセッションは後ろに配置する", () => {
    const sessions = [
      { id: 1, date: "" },
      { id: 2, date: undefined },
      { id: 3, date: "2026-08-06" },
      { id: 4, date: null },
    ];

    const sorted = sortMeetingSessionsDesc(sessions);

    expect(sorted.map((s) => s.id)).toEqual([3, 4, 2, 1]);
  });
});

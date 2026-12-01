/**
 * 議事録セッションを開催日の新しい順（降順）に並べ替える。
 * 同じ開催日の場合は id の降順とする。
 */
export function sortMeetingSessionsDesc<
  T extends { id: number; date?: string | null },
>(sessions: readonly T[]): T[] {
  return [...sessions].sort((a, b) => {
    const aDate = (a.date ?? "").trim();
    const bDate = (b.date ?? "").trim();
    if (bDate !== aDate) {
      return bDate > aDate ? 1 : -1;
    }
    return b.id - a.id;
  });
}

import { describe, expect, it } from "vitest";
import { BILL_VOTE_SNAPSHOTS } from "./bill-vote-snapshots";

describe("bill vote snapshots", () => {
  it("keeps every registered snapshot unique and well-formed", () => {
    expect(new Set(BILL_VOTE_SNAPSHOTS.map((item) => item.billId)).size).toBe(
      BILL_VOTE_SNAPSHOTS.length
    );
    for (const snapshot of BILL_VOTE_SNAPSHOTS) {
      expect(() => new URL(snapshot.sourceUrl)).not.toThrow();
      expect(snapshot.votes.length).toBeGreaterThan(0);
      const ids = snapshot.votes
        .map((vote) => vote.politicianId)
        .filter((id): id is string => id !== null);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });
});

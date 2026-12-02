import { describe, expect, it } from "vitest";
import { buildCommitteesIntro } from "./build-committees-intro";

const base = { councilName: "○○市議会" };

describe("buildCommitteesIntro", () => {
  it("本会議の記録しかないときは、委員会に触れない", () => {
    const text = buildCommitteesIntro({
      ...base,
      hasPlenary: true,
      hasCommittees: false,
    });
    expect(text).toContain("「本会議」");
    expect(text).not.toContain("「委員会」");
  });

  it("委員会の記録しかないときは、本会議に触れない", () => {
    const text = buildCommitteesIntro({
      ...base,
      hasPlenary: false,
      hasCommittees: true,
    });
    expect(text).toContain("「委員会」");
    expect(text).not.toContain("「本会議」");
  });

  it("両方あるとき、または何もないときは、両方を説明する", () => {
    for (const [hasPlenary, hasCommittees] of [
      [true, true],
      [false, false],
    ] as const) {
      const text = buildCommitteesIntro({
        ...base,
        hasPlenary,
        hasCommittees,
      });
      expect(text).toContain("「本会議」");
      expect(text).toContain("「委員会」");
      expect(text).toContain("○○市議会");
    }
  });
});

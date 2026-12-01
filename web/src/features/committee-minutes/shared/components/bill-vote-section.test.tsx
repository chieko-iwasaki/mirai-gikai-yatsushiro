// @vitest-environment jsdom

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { getFactionDirectorySectionId } from "@/features/politicians/shared/utils/faction-directory-links";
import type { BillVoteSnapshot } from "../types/bill-vote";
import { expandBillVotes } from "../utils/bill-votes";
import { BillVoteSection } from "./bill-vote-section";

const SNAPSHOT: BillVoteSnapshot = {
  billId: "bill-1",
  billNumber: "議第1号",
  targetTitle: "令和8年度○○市一般会計予算",
  meeting: "令和8年第1回定例会",
  sourceUrl: "https://example.com/votes.pdf",
  sourcePage: 1,
  scopeNote:
    "個別の取り組みだけではなく、令和8年度の一般会計予算全体への賛否です。",
  votes: expandBillVotes(
    [
      {
        faction: "会派A",
        members: [
          { politicianId: "a1", name: "議員A1" },
          { politicianId: "a2", name: "議員A2" },
          { politicianId: "a3", name: "議員A3" },
        ],
      },
      {
        faction: "会派B",
        members: [
          { politicianId: "b1", name: "議員B1" },
          { politicianId: "b2", name: "議員B2" },
        ],
      },
      { faction: null, members: [{ politicianId: "i1", name: "無所属議員" }] },
    ],
    ["○議○", "××", "○"]
  ),
};

function renderVotes(
  snapshot: BillVoteSnapshot,
  profiles: Map<string, string>,
  currentFactions: ReadonlySet<string>
) {
  const container = document.createElement("div");
  container.innerHTML = renderToStaticMarkup(
    <BillVoteSection
      snapshot={snapshot}
      profiles={profiles}
      currentFactions={currentFactions}
    />
  );
  return container;
}

describe("BillVoteSection", () => {
  it("explains the budget scope and links the source, faction, and people", () => {
    const container = renderVotes(
      SNAPSHOT,
      new Map([
        ["i1", "無所属議員"],
        ["a2", "議員A2"],
      ]),
      new Set(["会派A", "会派B"])
    );

    expect(container.textContent).toContain("個別の取り組みだけではなく");
    expect(container.textContent).toContain("一般会計予算全体への賛否");
    expect(container.textContent).toContain("賛成 3人");
    expect(container.textContent).toContain("反対 2人");
    expect(container.textContent).toContain("会派A（投票者2人）");
    expect(container.textContent).toContain("会派B（投票者2人）");
    expect(container.textContent).toContain("議長（採決に参加せず）");
    expect(
      container.querySelector(
        `a[href="/politicians#${getFactionDirectorySectionId("会派A")}"]`
      )?.textContent
    ).toBe("会派A");
    expect(
      container.querySelector(
        `a[href="/politicians#${getFactionDirectorySectionId("会派B")}"]`
      )?.textContent
    ).toBe("会派B");
    expect(
      container.querySelector('a[href="/politicians/i1"]')?.textContent
    ).toBe("無所属議員");
    expect(
      container.querySelector('a[href="/politicians/a2"]')?.textContent
    ).toBe("議員A2");
    expect(
      container.querySelector(`a[href="${SNAPSHOT.sourceUrl}#page=1"]`)
    ).not.toBeNull();
  });

  it("does not link a person to a missing or mismatched profile", () => {
    const container = renderVotes(
      SNAPSHOT,
      new Map([["i1", "別の議員"]]),
      new Set()
    );
    expect(container.textContent).toContain("無所属議員");
    expect(container.querySelector('a[href="/politicians/i1"]')).toBeNull();
    expect(container.querySelector('a[href="/politicians/a2"]')).toBeNull();
  });

  it("explains and links to the directory when a historical faction is absent", () => {
    const container = renderVotes(SNAPSHOT, new Map(), new Set(["現在の会派"]));
    const fallbackLink = container.querySelector(
      'a[href="/politicians#councillors-directory-heading"]'
    );

    expect(fallbackLink?.textContent).toBe("会派A");
    expect(fallbackLink?.getAttribute("aria-label")).toBe(
      "会派Aについて現在の議員一覧を表示"
    );
    expect(fallbackLink?.closest("li")?.textContent).toContain(
      "現在の議員一覧に同名の会派はありません。"
    );
    expect(
      container.querySelector('a[href^="/politicians#faction-"]')
    ).toBeNull();
  });

  it("shows members individually when their faction votes differently", () => {
    const snapshot: BillVoteSnapshot = {
      ...SNAPSHOT,
      votes: [
        { politicianId: "a", name: "議員A", faction: "会派A", result: "for" },
        {
          politicianId: "b",
          name: "議員B",
          faction: "会派A",
          result: "against",
        },
        {
          politicianId: "c",
          name: "議員C",
          faction: "会派A",
          result: "absent",
        },
      ],
    };
    const container = renderVotes(
      snapshot,
      new Map([
        ["a", "議員A"],
        ["b", "議員B"],
        ["c", "議員C"],
      ]),
      new Set(["会派A"])
    );
    expect(
      container.querySelector('a[href="/politicians/a"]')?.textContent
    ).toBe("議員A");
    expect(
      container.querySelector('a[href="/politicians/b"]')?.textContent
    ).toBe("議員B");
    expect(container.textContent).toContain("議員C（会派A）：欠席");
    expect(
      container.querySelector(
        'a[href="/politicians#councillors-directory-heading"]'
      )
    ).toBeNull();
    expect(
      container.querySelector('a[href^="/politicians#faction-"]')
    ).toBeNull();
  });
});

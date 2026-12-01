import { describe, expect, it } from "vitest";
import {
  homepageDefaults,
  homepageGuide,
  homepageKeys,
  isHomepageUrl,
  parseHomepageContent,
  parseHomepageRevision,
} from "./content";

describe("homepage content", () => {
  it("accepts every existing field and preserves the initial content", () => {
    expect(parseHomepageContent(homepageDefaults)).toEqual(homepageDefaults);
    expect(homepageKeys).toHaveLength(52);
  });
  it("trims input and preserves intentional body line breaks", () => {
    expect(
      parseHomepageContent({ ...homepageDefaults, aboutHeadline: " a\nb " })
        .aboutHeadline
    ).toBe("a\nb");
  });
  it.each([
    null,
    [],
    { ...homepageDefaults, extra: "x" },
    { ...homepageDefaults, heroTitle: 1 },
    { ...homepageDefaults, heroTitle: "" },
    { ...homepageDefaults, heroTitle: "x".repeat(201) },
    { ...homepageDefaults, cityDescription: "x".repeat(5001) },
    { ...homepageDefaults, sessionStatusStartDate: "2026/11/30" },
    { ...homepageDefaults, sessionStatusStartDate: "2026-1-1" },
  ])("rejects malformed or unknown-keyed values", (input) => {
    expect(() => parseHomepageContent(input)).toThrow();
  });
  it("accepts empty object (old DB data) and fills defaults for missing fields", () => {
    const result = parseHomepageContent({});
    expect(result).toEqual(homepageDefaults);
  });
  it("accepts partial old DB data (45 fields) and fills new fields with defaults", () => {
    // sessionStatus* フィールドが存在しない古いDBデータを模擬
    const oldData = { ...homepageDefaults } as Record<string, string>;
    delete oldData["sessionStatusName"];
    delete oldData["sessionStatusStartDate"];
    delete oldData["sessionStatusEndDate"];
    delete oldData["sessionStatusCustomText"];
    const result = parseHomepageContent(oldData);
    expect(result.sessionStatusName).toBe(
      homepageDefaults.sessionStatusName
    );
    expect(result.sessionStatusStartDate).toBe(
      homepageDefaults.sessionStatusStartDate
    );
  });
  it.each([
    "javascript:alert(1)",
    "//evil.example",
    "/\\evil.example",
    "https://user:pass@example.com",
    "http://example.com",
    "https:example.com",
    "https:///example.com",
    "/a\nb",
    "data:image/svg+xml,test",
  ])("rejects unsafe URLs: %s", (url) => {
    expect(isHomepageUrl(url)).toBe(false);
    expect(() =>
      parseHomepageContent({ ...homepageDefaults, topicsUrl: url })
    ).toThrow();
  });
  it.each([
    "/topics",
    "/sessions/a/questions?x=1#top",
    "https://example.com/image.png",
  ])("accepts safe URLs: %s", (url) => {
    expect(isHomepageUrl(url)).toBe(true);
  });
  it("keeps the automatic latest question link unless explicitly overridden", () => {
    expect(homepageGuide(homepageDefaults, "questions", "r8").url).toBe(
      "/sessions/r8/questions"
    );
    expect(
      homepageGuide(
        { ...homepageDefaults, questionsUrl: "/committees" },
        "questions",
        "r8"
      ).url
    ).toBe("/committees");
    expect(homepageGuide(homepageDefaults, "questions").url).toBe("");
  });
  it("returns budget link when set, and empty when unset", () => {
    expect(homepageGuide(homepageDefaults, "budget").url).toBe("");
    expect(
      homepageGuide(
        { ...homepageDefaults, budgetUrl: "/budget" },
        "budget"
      ).url
    ).toBe("/budget");
    expect(
      homepageGuide(
        { ...homepageDefaults, budgetUrl: "https://example.com/budget" },
        "budget"
      ).url
    ).toBe("https://example.com/budget");
  });
  it("validates optimistic concurrency revisions", () => {
    expect(parseHomepageRevision(0)).toBe(0);
    expect(parseHomepageRevision(2)).toBe(2);
    for (const value of [-1, 0.1, "1", null, Infinity])
      expect(() => parseHomepageRevision(value)).toThrow();
  });
});

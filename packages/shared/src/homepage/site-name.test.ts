import { describe, expect, it } from "vitest";
import {
  buildHashtag,
  buildSiteTitle,
  normalizeBrandName,
  resolveContentTokens,
  resolveSiteNameTokens,
} from "./site-name";

describe("buildSiteTitle", () => {
  it("サイト名＠自治体名 の形にする", () => {
    expect(buildSiteTitle("みらいぎかいっち", "大分市")).toBe(
      "みらいぎかいっち＠大分市"
    );
  });
});

describe("normalizeBrandName", () => {
  it("サイト名だけならそのまま、前後の空白は取り除く", () => {
    expect(normalizeBrandName(" みらい議会 ")).toBe("みらい議会");
  });

  it("「＠自治体名」まで入力されたら、サイト名の部分だけにする（全角・半角どちらも）", () => {
    expect(normalizeBrandName("みらいぎかいっち＠由布市")).toBe(
      "みらいぎかいっち"
    );
    expect(normalizeBrandName("みらい議会@由布市")).toBe("みらい議会");
  });
});

describe("buildHashtag", () => {
  it("空白を取り除く", () => {
    expect(buildHashtag("みらい 議会")).toBe("みらい議会");
    expect(buildHashtag("みらいぎかいっち")).toBe("みらいぎかいっち");
  });
});

describe("resolveSiteNameTokens", () => {
  const tokens = { siteTitle: "ほげ＠○○町", brandName: "ほげ" };

  it("{siteName} と {brandName} を置き換える（複数回も）", () => {
    expect(
      resolveSiteNameTokens(
        "{siteName}とは。{brandName}の目的。{siteName}です",
        tokens
      )
    ).toBe("ほげ＠○○町とは。ほげの目的。ほげ＠○○町です");
  });

  it("トークンがない文章はそのまま", () => {
    expect(resolveSiteNameTokens("普通の文章", tokens)).toBe("普通の文章");
  });
});

describe("resolveContentTokens", () => {
  it("オブジェクトのすべての値に適用する", () => {
    expect(
      resolveContentTokens(
        { a: "{siteName}", b: "x", c: "{brandName}の" },
        { siteTitle: "S＠C", brandName: "S" }
      )
    ).toEqual({ a: "S＠C", b: "x", c: "Sの" });
  });
});

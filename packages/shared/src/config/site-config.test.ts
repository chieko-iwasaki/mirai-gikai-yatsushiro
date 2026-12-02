import { describe, expect, it } from "vitest";
import { createSiteConfig } from "./site-config";

describe("createSiteConfig", () => {
  it("環境変数が空の場合はプレースホルダーの既定値になる", () => {
    const config = createSiteConfig({});
    expect(config.cityName).toBe("○○市");
    expect(config.councilName).toBe("○○市議会");
    expect(config.siteName).toBe("みらいぎかいっち＠○○市");
    expect(config.councilBaseUrl).toBe("");
  });

  it("既定の口調は大分弁で、議会名からキャッチコピーを組み立てる", () => {
    const config = createSiteConfig({ cityName: "別府市" });
    expect(config.interviewTone.dialectName).toBe("大分弁");
    expect(config.catchphrase).toBe("別府市議会、いま何しよん？");
    expect(config.interviewTone.anonymousNickname).toBe("別府市民さん");
  });

  it("自治体名を指定すると議会名・サイト名・キーワードに反映される", () => {
    const config = createSiteConfig({ cityName: "○○町" });
    expect(config.councilName).toBe("○○町議会");
    expect(config.siteName).toBe("みらいぎかいっち＠○○町");
    expect(config.keywords).toContain("○○町");
    expect(config.residentLabel).toBe("○○町民");
  });

  it("空白のみの値は無視する", () => {
    expect(createSiteConfig({ cityName: "  " }).cityName).toBe("○○市");
  });

  it("標準語に切り替えると方言の文言がなくなる", () => {
    const config = createSiteConfig({
      cityName: "別府市",
      interviewTone: "standard",
    });
    expect(config.interviewTone.dialectName).toBeNull();
    expect(config.catchphrase).toBe("別府市議会、いま何してる？");
  });

  it("記録の掲載範囲の注記は既定値があり、環境変数で変更できる", () => {
    expect(createSiteConfig().records).toEqual({
      since: "令和8年",
      before: "令和7年以前",
    });
    expect(
      createSiteConfig({ recordsSince: "令和9年", recordsBefore: "令和8年以前" })
        .records
    ).toEqual({ since: "令和9年", before: "令和8年以前" });
  });
});

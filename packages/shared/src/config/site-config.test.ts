import { describe, expect, it } from "vitest";
import { createSiteConfig } from "./site-config";

describe("createSiteConfig", () => {
  it("環境変数が空の場合はプレースホルダーの既定値になる", () => {
    const config = createSiteConfig({});
    expect(config.cityName).toBe("○○市");
    expect(config.councilName).toBe("○○市議会");
    expect(config.siteName).toBe("みらいぎかいっち＠○○市");
    expect(config.interviewTone.dialectName).toBeNull();
    expect(config.councilBaseUrl).toBe("");
  });

  it("自治体名を指定すると議会名・サイト名・キーワードに反映される", () => {
    const config = createSiteConfig({ cityName: "別府市" });
    expect(config.councilName).toBe("別府市議会");
    expect(config.siteName).toBe("みらいぎかいっち＠別府市");
    expect(config.keywords).toContain("別府市");
  });

  it("空白のみの値は無視する", () => {
    expect(createSiteConfig({ cityName: "  " }).cityName).toBe("○○市");
  });

  it("口調プリセットで大分弁を選べ、キャッチコピーも切り替わる", () => {
    const config = createSiteConfig({ interviewTone: "oita" });
    expect(config.interviewTone.dialectName).toBe("大分弁");
    expect(config.catchphrase).toBe("おおいたん市議会、いま何しよん？");
  });
});

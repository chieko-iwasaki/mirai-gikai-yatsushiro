import { describe, expect, it } from "vitest";
import { resolvePreviewUrl } from "./resolve-preview-url";

describe("resolvePreviewUrl", () => {
  it("サイト内パスに公開サイトのURLを付ける", () => {
    expect(resolvePreviewUrl("/img/a.png", "http://localhost:3002")).toBe(
      "http://localhost:3002/img/a.png"
    );
  });

  it("公開サイトのURL末尾のスラッシュは重ねない", () => {
    expect(resolvePreviewUrl("/img/a.png", "https://example.com/")).toBe(
      "https://example.com/img/a.png"
    );
  });

  it("https のURLや // 始まりはそのまま返す", () => {
    expect(resolvePreviewUrl("https://x.test/a.png", "http://localhost")).toBe(
      "https://x.test/a.png"
    );
    expect(resolvePreviewUrl("//x.test/a.png", "http://localhost")).toBe(
      "//x.test/a.png"
    );
  });
});

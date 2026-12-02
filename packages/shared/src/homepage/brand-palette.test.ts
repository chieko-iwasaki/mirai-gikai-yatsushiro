import { describe, expect, it } from "vitest";
import {
  buildBrandPalette,
  buildThemeCss,
  DEFAULT_BRAND_COLOR,
  isBrandColor,
} from "./brand-palette";

describe("isBrandColor", () => {
  it.each(["#d97792", "#FFFFFF", "#000000"])("受け付ける: %s", (value) => {
    expect(isBrandColor(value)).toBe(true);
  });
  it.each(["d97792", "#fff", "#12345g", "red", "", "#d977921"])(
    "受け付けない: %s",
    (value) => {
      expect(isBrandColor(value)).toBe(false);
    }
  );
});

describe("buildBrandPalette", () => {
  it("基準色をそのまま主色にし、薄い色は白に近づける", () => {
    const palette = buildBrandPalette("#2266cc");
    expect(palette["--brand"]).toBe("#2266cc");
    expect(palette["--primary"]).toBe("#2266cc");
    expect(palette["--brand-light"]).toMatch(/^#[0-9a-f]{6}$/);
    expect(palette["--brand-light"]).not.toBe("#2266cc");
  });

  it("暗い色には白い文字、明るい色には濃い文字を使う", () => {
    expect(buildBrandPalette("#1a3a8a")["--primary-foreground"]).toBe(
      "#fafafa"
    );
    expect(buildBrandPalette("#ffe066")["--primary-foreground"]).toBe(
      "#1f2937"
    );
  });

  it("不正な値はエラーにする", () => {
    expect(() => buildBrandPalette("blue")).toThrow();
  });
});

describe("buildThemeCss", () => {
  it("既定色や不正な値のときは何も出さない", () => {
    expect(buildThemeCss(DEFAULT_BRAND_COLOR)).toBe("");
    expect(buildThemeCss("#D97792")).toBe("");
    expect(buildThemeCss("invalid")).toBe("");
  });

  it("別の色のときは :root の変数を出す", () => {
    const css = buildThemeCss("#2266cc");
    expect(css.startsWith(":root{")).toBe(true);
    expect(css).toContain("--brand:#2266cc");
    expect(css).toContain("--home-hero-base:");
  });
});

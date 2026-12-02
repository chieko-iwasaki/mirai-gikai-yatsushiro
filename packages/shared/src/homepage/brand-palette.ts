/**
 * ブランドカラー1色から、サイト全体の配色（CSS変数）を組み立てる純粋関数。
 * 管理画面のトップページ編集で選んだ色を、公開サイトに反映するために使う。
 */

/** globals.css の既定色（この色のときは追加のCSSを出さず、手作りの既定配色を使う） */
export const DEFAULT_BRAND_COLOR = "#d97792";

const HEX_PATTERN = /^#[0-9a-fA-F]{6}$/;

type Rgb = readonly [number, number, number];

export function isBrandColor(value: string): boolean {
  return HEX_PATTERN.test(value);
}

function parseHex(hex: string): Rgb {
  return [
    Number.parseInt(hex.slice(1, 3), 16),
    Number.parseInt(hex.slice(3, 5), 16),
    Number.parseInt(hex.slice(5, 7), 16),
  ];
}

function toHex([r, g, b]: Rgb): string {
  const part = (n: number) =>
    Math.round(Math.min(255, Math.max(0, n)))
      .toString(16)
      .padStart(2, "0");
  return `#${part(r)}${part(g)}${part(b)}`;
}

/** base に other を ratio（0〜1）の割合で混ぜる */
function mix(base: Rgb, other: Rgb, ratio: number): Rgb {
  return [
    base[0] + (other[0] - base[0]) * ratio,
    base[1] + (other[1] - base[1]) * ratio,
    base[2] + (other[2] - base[2]) * ratio,
  ];
}

const WHITE: Rgb = [255, 255, 255];
const BLACK: Rgb = [0, 0, 0];

function luminance([r, g, b]: Rgb): number {
  const channel = (value: number) => {
    const s = value / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** 彩度を下げる（灰色に近づける） */
function mute(base: Rgb, ratio: number): Rgb {
  const gray = (base[0] + base[1] + base[2]) / 3;
  return mix(base, [gray, gray, gray], ratio);
}

/** CSS変数名（先頭の -- 付き）→ 色 の対応を返す */
export function buildBrandPalette(hex: string): Record<string, string> {
  if (!isBrandColor(hex)) {
    throw new Error("ブランドカラーは #RRGGBB 形式で指定してください");
  }
  const base = parseHex(hex);
  const dark = mute(mix(base, BLACK, 0.55), 0.2);

  return {
    "--brand": toHex(base),
    "--brand-light": toHex(mix(base, WHITE, 0.93)),
    "--brand-accent": toHex(mute(mix(base, WHITE, 0.78), 0.4)),
    "--primary": toHex(base),
    "--primary-accent": toHex(mix(base, BLACK, 0.1)),
    // 明るい色の上でも文字が読めるよう、前景色を切り替える
    "--primary-foreground": luminance(base) > 0.4 ? "#1f2937" : "#fafafa",
    "--home-hero-base": toHex(mix(base, WHITE, 0.8)),
    "--home-hero-middle": toHex(mix(base, WHITE, 0.86)),
    "--home-hero-surface": toHex(mix(base, WHITE, 0.97)),
    "--home-hero-border": toHex(mix(base, WHITE, 0.6)),
    "--home-hero-badge": toHex(mix(dark, WHITE, 0.05)),
    "--home-hero-title": toHex(mix(dark, BLACK, 0.35)),
    "--home-hero-subtitle": toHex(mix(dark, BLACK, 0.1)),
    "--home-hero-scroll": toHex(mute(dark, 0.3)),
    "--mirai-gradient-start": toHex(mix(base, WHITE, 0.6)),
    "--mirai-gradient-end": toHex(mix(base, WHITE, 0.85)),
  };
}

/**
 * <style> に埋め込む CSS を返す。
 * 既定色のとき（または不正な値のとき）は空文字を返し、globals.css の既定配色をそのまま使う。
 */
export function buildThemeCss(hex: string): string {
  if (!isBrandColor(hex) || hex.toLowerCase() === DEFAULT_BRAND_COLOR) {
    return "";
  }
  const declarations = Object.entries(buildBrandPalette(hex))
    .map(([name, value]) => `${name}:${value}`)
    .join(";");
  return `:root{${declarations}}`;
}

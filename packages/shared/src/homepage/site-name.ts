/**
 * サイト名まわりの純粋関数。
 * 画面に出る名前は「サイト名＠自治体名」。サイト名（ブランド名）を管理画面で変えると、
 * 公開サイト・管理画面・AIの文言の全体が一斉に変わる。
 */

/** 区切りに使う記号。入力では全角「＠」も半角「@」も受け付ける */
const SEPARATOR = "＠";
const SEPARATOR_PATTERN = /[＠@]/;

/** 画面に出るサイトの名前 例: みらいぎかいっち＠大分市 */
export function buildSiteTitle(brandName: string, cityName: string): string {
  return `${brandName}${SEPARATOR}${cityName}`;
}

/**
 * 管理画面で「みらいぎかいっち＠大分市」のように自治体名まで入力されても、
 * サイト名の部分（「＠」より前）だけを取り出す。自治体名は自動で付くため。
 */
export function normalizeBrandName(value: string): string {
  const index = value.search(SEPARATOR_PATTERN);
  return (index >= 0 ? value.slice(0, index) : value).trim();
}

/** 管理画面のサイト名から X などのハッシュタグ（# なし）を作る。空白は使えないので取り除く */
export function buildHashtag(brandName: string): string {
  return brandName.replace(/\s+/gu, "");
}

export type SiteNameTokens = {
  /** 画面に出る名前（サイト名＠自治体名） */
  siteTitle: string;
  /** サイト名（ブランド名）だけ */
  brandName: string;
};

/**
 * 文章の中の {siteName}（サイト名＠自治体名）と {brandName}（サイト名だけ）を置き換える。
 * 管理画面で編集できる文章にサイト名を含めても、サイト名の変更に追従させるために使う。
 */
export function resolveSiteNameTokens(
  text: string,
  tokens: SiteNameTokens
): string {
  return text
    .replaceAll("{siteName}", tokens.siteTitle)
    .replaceAll("{brandName}", tokens.brandName);
}

/** 値がすべて文字列のオブジェクトに、resolveSiteNameTokens をまとめて適用する */
export function resolveContentTokens<T extends Record<string, string>>(
  content: T,
  tokens: SiteNameTokens
): T {
  return Object.fromEntries(
    Object.entries(content).map(([key, value]) => [
      key,
      resolveSiteNameTokens(value, tokens),
    ])
  ) as T;
}

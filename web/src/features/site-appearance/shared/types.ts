export type SiteAppearance = {
  /** サイトの表示名（ヘッダー・タブ・フッターなど） */
  siteTitle: string;
  /** シンボル画像のURL（サイト内パスまたはhttps） */
  symbolUrl: string;
  /** サイト全体の基準色（#RRGGBB） */
  brandColor: string;
  /** ブラウザのタブのアイコンのURL */
  iconUrl: string;
  /** SNS共有用の画像のURL */
  ogpImageUrl: string;
  /** 運営者名 */
  operatorName: string;
  /** 運営者への連絡先URL（空ならリンクなし） */
  operatorContactUrl: string;
  /** 議会の公式サイトのURL（空ならリンクなし） */
  councilBaseUrl: string;
  /** 議会の議案・議決結果ページのURL（空ならリンクなし） */
  councilBillsUrl: string;
};
